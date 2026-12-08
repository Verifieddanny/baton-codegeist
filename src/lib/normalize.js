// Turn Jira REST v3 shapes into the compact snapshot the engine expects.

/** Walk an Atlassian Document Format tree, collecting plain text and mentions. */
export function readAdf(node, acc = { text: [], mentions: new Set() }) {
  if (!node) return acc;
  if (typeof node === 'string') {
    acc.text.push(node);
    return acc;
  }
  if (node.type === 'text' && node.text) acc.text.push(node.text);
  if (node.type === 'mention' && node.attrs?.id) {
    acc.mentions.add(node.attrs.id);
    acc.text.push(node.attrs.text || '@someone');
  }
  if (node.type === 'hardBreak') acc.text.push('\n');
  for (const child of node.content || []) readAdf(child, acc);
  if (['paragraph', 'heading', 'listItem', 'codeBlock'].includes(node.type)) acc.text.push('\n');
  return acc;
}

export function adfToText(doc) {
  const { text, mentions } = readAdf(doc);
  return { text: text.join(' ').replace(/ ?\n ?/g, '\n').replace(/[ \t]+/g, ' ').trim(), mentions: [...mentions] };
}

export const person = (u) =>
  u
    ? {
        accountId: u.accountId,
        displayName: u.displayName,
        avatarUrl: u.avatarUrls?.['48x48'] || u.avatarUrl,
        accountType: u.accountType,
        active: u.active,
      }
    : null;

function linksOf(fields) {
  return (fields.issuelinks || []).map((l) => {
    const other = l.outwardIssue || l.inwardIssue;
    return {
      type: l.type?.name,
      direction: l.outwardIssue ? 'outward' : 'inward',
      label: l.outwardIssue ? l.type?.outward : l.type?.inward,
      key: other?.key,
      summary: other?.fields?.summary,
      statusCategory: other?.fields?.status?.statusCategory?.key,
    };
  });
}

function changelogAuthors(changelog) {
  const m = new Map();
  for (const h of changelog?.histories || []) {
    const a = person(h.author);
    if (!a?.accountId) continue;
    const e = m.get(a.accountId) || { ...a, count: 0 };
    e.count += 1;
    m.set(a.accountId, e);
  }
  return [...m.values()];
}

/** Ownership hand-offs recorded in the changelog (assignee changes). */
export function assigneeHistory(changelog) {
  const out = [];
  for (const h of changelog?.histories || [])
    for (const it of h.items || [])
      if (it.field === 'assignee')
        out.push({ at: h.created, by: person(h.author)?.displayName, from: it.fromString, to: it.toString });
  return out.sort((a, b) => new Date(a.at) - new Date(b.at));
}

export function normalizeIssue(raw, { site } = {}) {
  const f = raw.fields || {};
  const comments = (f.comment?.comments || []).map((c) => {
    const { text, mentions } = adfToText(c.body);
    return { id: c.id, author: person(c.author), created: c.created, text, mentions };
  });
  return {
    key: raw.key,
    id: raw.id,
    url: site ? `${site}/browse/${raw.key}` : undefined,
    summary: f.summary,
    type: f.issuetype?.name,
    typeIcon: f.issuetype?.iconUrl,
    status: f.status?.name,
    statusCategory: f.status?.statusCategory?.key, // new | indeterminate | done
    priority: f.priority?.name,
    dueDate: f.duedate || null,
    created: f.created,
    updated: f.updated,
    projectKey: f.project?.key,
    projectName: f.project?.name,
    labels: f.labels || [],
    assignee: person(f.assignee),
    reporter: person(f.reporter),
    description: f.description ? adfToText(f.description).text.slice(0, 600) : '',
    links: linksOf(f),
    comments,
    changelogAuthors: changelogAuthors(raw.changelog),
    handoffs: assigneeHistory(raw.changelog),
  };
}
