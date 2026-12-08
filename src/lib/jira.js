// Thin Jira + Confluence client over Forge's product fetch. Everything runs
// as the calling user (asUser), so Baton never sees more than the person
// using it is allowed to see.
import api, { route } from '@forge/api';
import { normalizeIssue, person } from './normalize.js';

const ISSUE_FIELDS = [
  'summary', 'issuetype', 'status', 'priority', 'duedate', 'created', 'updated',
  'project', 'labels', 'assignee', 'reporter', 'issuelinks', 'comment', 'description',
];

export class ProductError extends Error {
  constructor(status, body, what) {
    super(`${what} failed (${status}): ${String(body).slice(0, 300)}`);
    this.status = status;
  }
}

function client(as) {
  return as === 'app' ? api.asApp() : api.asUser();
}

// Atlassian sometimes refuses a request for a moment: rate limits (429), brief outages (5xx),
// or a site-wide lock such as 403 "Tenant is restricted: migration". Those are retried with
// backoff, so a handover isn't left half-done by a blip. Real permission errors fail at once.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const transient = (status, text) => status === 429 || status >= 500 || (status === 403 && /tenant is restricted/i.test(text));
export async function withRetry(send, { tries = 4 } = {}) {
  for (let i = 0; ; i++) {
    const res = await send();
    const text = res.status === 204 ? '' : await res.text();
    if (res.ok || i >= tries - 1 || !transient(res.status, text)) return { res, text };
    const wait = Number(res.headers?.get?.('Retry-After')) * 1000 || 600 * 2 ** i;
    await sleep(Math.min(wait, 4000));
  }
}

async function jira(r, { method = 'GET', body, as = 'user', what = 'Jira request' } = {}) {
  const { res, text } = await withRetry(() => client(as).requestJira(r, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  if (res.status === 204) return null;
  if (!res.ok) throw new ProductError(res.status, text, what);
  return text ? JSON.parse(text) : null;
}

async function confluence(r, { method = 'GET', body, what = 'Confluence request' } = {}) {
  const { res, text } = await withRetry(() => api.asUser().requestConfluence(r, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  if (!res.ok) throw new ProductError(res.status, text, what);
  return text ? JSON.parse(text) : null;
}

let cachedSite;
export async function siteUrl() {
  if (cachedSite) return cachedSite;
  const info = await jira(route`/rest/api/3/serverInfo`, { what: 'serverInfo' });
  cachedSite = info?.baseUrl?.replace(/\/$/, '');
  return cachedSite;
}

export async function myself() {
  return person(await jira(route`/rest/api/3/myself`, { what: 'myself' }));
}

export async function getUser(accountId) {
  return person(await jira(route`/rest/api/3/user?accountId=${accountId}`, { what: 'user' }));
}

const isPerson = (u) => u.accountType === 'atlassian' && u.active;

export async function searchUsers(query) {
  const q = String(query || '').trim();
  const users = q ? await jira(route`/rest/api/3/user/search?query=${q}&maxResults=10`, { what: 'user search' }) : [];
  const found = (users || []).filter(isPerson);
  if (found.length) return found.map(person);
  // Jira's search index lags behind for people who joined recently, and an
  // empty query matches nobody. Fall back to the site's user list.
  const all = await jira(route`/rest/api/3/users/search?maxResults=200`, { what: 'user list' });
  const needle = q.toLowerCase();
  return (all || [])
    .filter((u) => isPerson(u) && (!needle || u.displayName?.toLowerCase().includes(needle)))
    .slice(0, 10)
    .map(person);
}

/** Resolve "me", an accountId, or a name/email fragment to one person. */
export async function resolvePerson(who, fallbackAccountId) {
  const q = String(who || '').trim();
  if (!q || /^(me|myself|i)$/i.test(q)) return fallbackAccountId ? getUser(fallbackAccountId) : myself();
  if (/^[0-9a-f:-]{20,}$/i.test(q)) return getUser(q);
  const found = await searchUsers(q);
  if (!found.length) throw new Error(`No Jira user matches "${q}"`);
  return found[0];
}

export async function searchIssues(jql, { max = 100, changelog = true } = {}) {
  const out = [];
  let nextPageToken;
  do {
    const page = await jira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      what: 'issue search',
      body: {
        jql,
        fields: ISSUE_FIELDS,
        maxResults: Math.min(50, max - out.length),
        ...(changelog ? { expand: 'changelog' } : {}),
        ...(nextPageToken ? { nextPageToken } : {}),
      },
    });
    out.push(...(page?.issues || []));
    nextPageToken = page?.nextPageToken;
  } while (nextPageToken && out.length < max);
  const site = await siteUrl();
  return out.map((raw) => normalizeIssue(raw, { site }));
}

export async function openCount(accountId) {
  try {
    const r = await jira(route`/rest/api/3/search/approximate-count`, {
      method: 'POST',
      what: 'approximate count',
      body: { jql: `assignee = "${accountId}" AND statusCategory != Done` },
    });
    return r?.count ?? 0;
  } catch {
    return 0;
  }
}

export async function getIssue(key) {
  const raw = await jira(route`/rest/api/3/issue/${key}?fields=${ISSUE_FIELDS.join(',')}&expand=changelog`, { what: `issue ${key}` });
  return normalizeIssue(raw, { site: await siteUrl() });
}

export async function assign(key, accountId) {
  return jira(route`/rest/api/3/issue/${key}/assignee`, { method: 'PUT', body: { accountId }, what: `assign ${key}` });
}

export async function comment(key, adf) {
  return jira(route`/rest/api/3/issue/${key}/comment`, { method: 'POST', body: { body: adf }, what: `comment on ${key}` });
}

export async function listSpaces() {
  const r = await confluence(route`/wiki/api/v2/spaces?limit=50&status=current`, { what: 'list spaces' });
  // Team spaces only: a handover page belongs where the team can find it.
  return (r?.results || []).filter((s) => s.type !== 'personal').map((s) => ({ id: s.id, key: s.key, name: s.name, type: s.type }));
}

export async function createPage({ spaceId, title, storage }) {
  const page = await confluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    what: 'create page',
    body: { spaceId, status: 'current', title, body: { representation: 'storage', value: storage } },
  });
  const site = await siteUrl();
  return { id: page.id, title: page.title, url: page._links?.webui ? `${site}/wiki${page._links.webui}` : undefined };
}
