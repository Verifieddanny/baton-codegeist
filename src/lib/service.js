// Baton's use cases. The Custom UI resolvers and the Rovo / MCP actions both
// call these, so the agent and the UI behave identically.
import { buildPack, handoverNote, whoKnows, openQuestionsFor } from './engine.js';
import { getAppContext } from '@forge/api';
import * as jira from './jira.js';
import * as store from './store.js';
import { handoverCommentAdf, handoverPageStorage } from './render.js';

const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);
const jqlString = (s) => `"${String(s).replace(/["\\]/g, ' ').trim()}"`;

/**
 * Deep link to a pack on the Baton global page. Forge serves global pages at
 * /jira/apps/<appId>/<environmentId>; the desk reads /pack/<id> from its
 * own history. Outside the Forge runtime (tests) it falls back to the site.
 */
export function deskUrl(site, packId) {
  let base = `${site}/jira/apps`;
  try {
    const { appAri, environmentAri } = getAppContext();
    base = `${site}/jira/apps/${appAri.appId}/${environmentAri.environmentId}`;
  } catch {
    /* not in the Forge runtime */
  }
  return packId ? `${base}/pack/${encodeURIComponent(packId)}` : base;
}

/** Build and store a draft handover pack for `who` (defaults to the caller). */
export async function preparePack({ who, from, until, callerId }) {
  const owner = await jira.resolvePerson(who, callerId);
  const window = { from: iso(from) || iso(Date.now()), until: iso(until) };
  const ownerJql = `assignee = "${owner.accountId}" AND statusCategory != Done ORDER BY priority DESC, duedate ASC`;
  const watchJql = `watcher = "${owner.accountId}" AND (assignee != "${owner.accountId}" OR assignee is EMPTY) AND statusCategory != Done AND updated >= -30d ORDER BY updated DESC`;

  const [issues, watched] = await Promise.all([
    jira.searchIssues(ownerJql, { max: 100 }),
    jira.searchIssues(watchJql, { max: 30, changelog: false }).catch(() => []),
  ]);

  // Load for everyone who could plausibly take something over.
  const candidates = new Set();
  for (const i of issues) {
    for (const c of i.comments) if (c.author?.accountId) candidates.add(c.author.accountId);
    for (const e of i.changelogAuthors) candidates.add(e.accountId);
    if (i.reporter?.accountId) candidates.add(i.reporter.accountId);
  }
  candidates.delete(owner.accountId);
  const ids = [...candidates].slice(0, 15);
  const counts = await Promise.all(ids.map((id) => jira.openCount(id)));
  const load = Object.fromEntries(ids.map((id, i) => [id, counts[i]]));

  const pack = buildPack({ owner, issues, mentions: watched, window, load });
  const site = await jira.siteUrl();
  return store.savePack({ ...pack, status: 'draft', createdBy: callerId, site, load });
}

function canAct(pack, callerId) {
  return callerId && (pack.owner.accountId === callerId || pack.createdBy === callerId);
}

/**
 * Pass the baton: reassign each item to its chosen successor, leave the
 * handover note as a comment, record the trail, and optionally publish a
 * Confluence page.
 *
 * @param assignments { [issueKey]: accountId | null } overrides; omitted keys use the suggestion
 * @param notes { [issueKey]: string } personal notes from the owner
 */
export async function passBaton({ packId, assignments = {}, notes = {}, spaceId, callerId, only }) {
  const pack = await store.getPack(packId);
  if (!pack) throw new Error(`No handover pack ${packId}`);
  if (!canAct(pack, callerId)) throw new Error('Only the person handing over (or whoever prepared the pack) can pass the baton.');
  if (pack.status === 'passed') return pack;

  const site = pack.site || (await jira.siteUrl());
  const packUrl = deskUrl(site, pack.id);
  const results = [];
  const keys = only?.length ? new Set(only) : null;

  for (const item of pack.items) {
    if (keys && !keys.has(item.key)) continue;
    const chosenId = item.key in assignments ? assignments[item.key] : item.successor?.accountId;
    if (!chosenId) {
      results.push({ key: item.key, status: 'skipped', reason: 'No successor chosen' });
      continue;
    }
    const successor =
      item.candidates?.find((c) => c.accountId === chosenId) ??
      (item.successor?.accountId === chosenId ? item.successor : await jira.getUser(chosenId));
    const note = handoverNote(item, { owner: pack.owner, window: pack.window, personalNote: notes[item.key] });
    try {
      await jira.assign(item.key, successor.accountId);
      await jira.comment(item.key, handoverCommentAdf({ ...item, note }, { owner: pack.owner, successor, window: pack.window, packUrl }));
      await store.appendTrail(item.key, {
        packId: pack.id,
        at: new Date().toISOString(),
        from: pack.owner,
        to: { accountId: successor.accountId, displayName: successor.displayName, avatarUrl: successor.avatarUrl },
        risk: item.risk.level,
        note,
        until: pack.window?.until,
      });
      await store.markReceived(successor.accountId, pack.id);
      results.push({ key: item.key, status: 'passed', to: successor.displayName, toId: successor.accountId });
    } catch (e) {
      results.push({ key: item.key, status: 'failed', reason: e.message });
    }
  }

  let page = null;
  if (spaceId) {
    try {
      const passed = new Set(results.filter((r) => r.status === 'passed').map((r) => r.key));
      const view = {
        ...pack,
        items: pack.items.map((it) => {
          const r = results.find((x) => x.key === it.key);
          return r?.status === 'passed'
            ? { ...it, passed: true, successor: { accountId: r.toId, displayName: r.to } }
            : { ...it, passed: false };
        }),
      };
      view.successors = Object.values(
        view.items.filter((i) => passed.has(i.key)).reduce((m, i) => {
          const s = (m[i.successor.accountId] ||= { ...i.successor, items: [] });
          s.items.push(i.key);
          return m;
        }, {}),
      );
      page = await jira.createPage({
        spaceId,
        title: `Handover: ${pack.owner.displayName}${pack.window?.until ? ` (away until ${pack.window.until})` : ''} · ${pack.id.slice(-4)}`,
        storage: handoverPageStorage(view, { site }),
      });
    } catch (e) {
      page = { error: e.message };
    }
  }

  return store.updatePack(pack.id, {
    status: results.some((r) => r.status === 'passed') ? 'passed' : pack.status,
    passedAt: new Date().toISOString(),
    results,
    page,
    notes,
  });
}

/** Packs where items were handed to `accountId`, with just their items. */
export async function inheritedBy(accountId) {
  const packs = await store.packsReceivedBy(accountId);
  return packs.map((p) => ({
    id: p.id,
    from: p.owner,
    window: p.window,
    passedAt: p.passedAt,
    page: p.page?.url,
    items: p.items
      .filter((it) => p.results?.some((r) => r.key === it.key && r.toId === accountId))
      .map((it) => ({ key: it.key, summary: it.summary, url: it.url, risk: it.risk.level, note: it.note, questions: it.risk.questions })),
  }));
}

export async function whoKnowsAbout(topic) {
  const q = String(topic || '').trim();
  if (!q) throw new Error('Tell me what to look for, an issue key or a topic.');
  const isKey = /^[A-Z][A-Z0-9_]+-\d+$/.test(q);
  const jql = isKey ? `key = ${q} OR issue in linkedIssues(${q})` : `text ~ ${jqlString(q)} ORDER BY updated DESC`;
  const issues = await jira.searchIssues(jql, { max: 40 });
  const people = whoKnows(issues).slice(0, 6);
  return {
    topic: q,
    searched: issues.length,
    people: people.map((p) => ({
      accountId: p.accountId,
      displayName: p.displayName,
      avatarUrl: p.avatarUrl,
      score: Math.round(p.score * 10) / 10,
      roles: p.roles,
      issues: p.issues.slice(0, 5),
    })),
  };
}

export async function issueTrail(key) {
  const [trail, issue] = await Promise.all([store.getTrail(key), jira.getIssue(key)]);
  const owner = issue.assignee;
  const questions = owner ? openQuestionsFor(issue, owner.accountId) : [];
  return { key, summary: issue.summary, assignee: owner, handoffs: issue.handoffs, trail, questions };
}
