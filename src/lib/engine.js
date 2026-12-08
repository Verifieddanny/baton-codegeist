// Baton's handover engine: pure functions with no Forge or network
// dependencies, so they can be unit-tested with plain fixtures.
//
// Input is a normalized snapshot of the leaver's work (see normalize.js).
// Output is a "handover pack": every open item scored for risk, with the
// people who know it best, a suggested successor, the unanswered questions
// waiting on the leaver, and a written handover note.

const DAY = 24 * 60 * 60 * 1000;

export const PRIORITY_WEIGHT = {
  Highest: 30,
  High: 20,
  Medium: 10,
  Low: 5,
  Lowest: 2,
};

export const RISK_LEVELS = [
  { level: 'critical', min: 60, label: 'Hand over first' },
  { level: 'watch', min: 35, label: 'Needs a clear note' },
  { level: 'calm', min: 0, label: 'Safe to park' },
];

export function riskLevel(score) {
  return RISK_LEVELS.find((r) => score >= r.min);
}

const toTime = (v) => (v ? new Date(v).getTime() : null);

/**
 * Comments that @mention `accountId` and that the person never answered:
 * no later comment by them on the same issue.
 */
/** Baton's own handover comments mention the new owner but aren't questions. */
export const isBatonNote = (c) => /^\W*Baton passed\s+from\s/.test(c?.text || '');

export function openQuestionsFor(issue, accountId) {
  const comments = [...(issue.comments || [])].sort(
    (a, b) => toTime(a.created) - toTime(b.created),
  );
  const out = [];
  comments.forEach((c, i) => {
    if (!c.mentions?.includes(accountId)) return;
    if (c.author?.accountId === accountId) return;
    if (isBatonNote(c)) return;
    const answered = comments
      .slice(i + 1)
      .some((later) => later.author?.accountId === accountId);
    if (!answered) {
      out.push({
        commentId: c.id,
        from: c.author,
        created: c.created,
        excerpt: excerpt(c.text, 180),
      });
    }
  });
  return out;
}

export function excerpt(text = '', n = 160) {
  const t = String(text).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}

/**
 * Everyone who has touched the issue apart from the leaver, ranked by how
 * much they know about it.
 */
export function collaboratorsOf(issue, ownerId) {
  const people = new Map();
  const bump = (person, pts, why) => {
    if (!person?.accountId || person.accountId === ownerId) return;
    if (person.active === false || person.accountType === 'app') return;
    const p = people.get(person.accountId) || {
      accountId: person.accountId,
      displayName: person.displayName,
      avatarUrl: person.avatarUrl,
      score: 0,
      signals: {},
    };
    p.score += pts;
    p.signals[why] = (p.signals[why] || 0) + 1;
    people.set(person.accountId, p);
  };
  for (const c of issue.comments || []) bump(c.author, 2, 'comments');
  for (const e of issue.changelogAuthors || [])
    for (let i = 0; i < (e.count || 1); i++) bump(e, 1, 'edits');
  if (issue.reporter) bump(issue.reporter, 1.5, 'reported');
  for (const w of issue.watchers || []) bump(w, 0.5, 'watching');
  return [...people.values()].sort((a, b) => b.score - a.score);
}

export function scoreIssue(issue, { ownerId, window, now }) {
  const reasons = [];
  let score = 0;
  const add = (pts, why) => {
    score += pts;
    reasons.push({ pts, why });
  };

  const prio = PRIORITY_WEIGHT[issue.priority] ?? 8;
  add(prio, `${issue.priority || 'Unset'} priority`);

  const due = toTime(issue.dueDate);
  const until = toTime(window?.until) ?? now + 14 * DAY;
  if (due !== null) {
    if (due < now) add(35, `Overdue since ${issue.dueDate}`);
    else if (due <= until) add(30, `Due ${issue.dueDate}, while you're away`);
  }

  const openLinks = (issue.links || []).filter((l) => l.statusCategory !== 'done');
  const blocks = openLinks.filter((l) => l.type === 'Blocks' && l.direction === 'outward');
  const blockedBy = openLinks.filter((l) => l.type === 'Blocks' && l.direction === 'inward');
  if (blocks.length) add(Math.min(blocks.length, 2) * 15, `Blocks ${blocks.map((l) => l.key).join(', ')}`);
  if (blockedBy.length) add(5, `Waiting on ${blockedBy.map((l) => l.key).join(', ')}`);

  const questions = openQuestionsFor(issue, ownerId);
  if (questions.length)
    add(Math.min(questions.length, 2) * 10, `${questions.length} unanswered question${questions.length > 1 ? 's' : ''}`);

  const collaborators = collaboratorsOf(issue, ownerId);
  if (!collaborators.length) add(20, 'Nobody else has touched this');

  if (issue.statusCategory === 'indeterminate') add(10, `Mid-flight (${issue.status})`);
  const updated = toTime(issue.updated);
  if (updated && now - updated > 14 * DAY) add(5, `Quiet for ${Math.round((now - updated) / DAY)} days`);

  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, ...riskLevel(score), reasons, questions, collaborators };
}

/**
 * Pick a successor per item. People are rewarded for knowing the issue and the
 * project, and penalised for load (their current open issues plus what this
 * pack has already given them), so one teammate doesn't get everything.
 */
export function suggestSuccessors(items, { load = {}, exclude = [] } = {}) {
  const projectFamiliarity = new Map(); // `${project}:${accountId}` -> n
  for (const it of items)
    for (const c of it.collaborators)
      projectFamiliarity.set(
        `${it.projectKey}:${c.accountId}`,
        (projectFamiliarity.get(`${it.projectKey}:${c.accountId}`) || 0) + 1,
      );

  const assigned = new Map();
  // Riskiest items get first pick of the best-placed people.
  const order = [...items].sort((a, b) => b.risk.score - a.risk.score);
  for (const it of order) {
    const ranked = it.collaborators
      .filter((c) => !exclude.includes(c.accountId))
      .map((c) => {
        const fam = projectFamiliarity.get(`${it.projectKey}:${c.accountId}`) || 0;
        const pending = assigned.get(c.accountId) || 0;
        const open = load[c.accountId] ?? 0;
        const fit = c.score + fam * 0.75 - pending * 1.5 - open * 0.15;
        return { ...c, fit: Math.round(fit * 10) / 10 };
      })
      .sort((a, b) => b.fit - a.fit);
    it.candidates = ranked.slice(0, 4);
    it.successor = ranked[0] || null;
    if (it.successor) assigned.set(it.successor.accountId, (assigned.get(it.successor.accountId) || 0) + 1);
  }
  return items;
}

export function nextStepFor(item) {
  if (item.risk.questions.length) return `Answer ${item.risk.questions[0].from?.displayName || 'the open question'} first`;
  if (item.links?.some((l) => l.type === 'Blocks' && l.direction === 'outward' && l.statusCategory !== 'done'))
    return 'Unblock the linked work before anything else';
  if (item.statusCategory === 'indeterminate') return `Pick it up where it is (${item.status})`;
  if (item.dueDate) return `Plan for the ${item.dueDate} due date`;
  return 'Review, then decide whether it can wait';
}

/** The written handover note for one item, as plain sections. */
export function handoverNote(item, { owner, window, personalNote }) {
  const lines = [];
  lines.push({ h: 'Where it stands', t: `${item.status}. Last touched ${item.updated?.slice(0, 10) || 'unknown'}.` });
  if (item.risk.reasons.length)
    lines.push({ h: 'Why it matters', t: item.risk.reasons.map((r) => r.why).join(' · ') });
  if (item.risk.questions.length)
    lines.push({
      h: 'Waiting on an answer',
      t: item.risk.questions.map((q) => `${q.from?.displayName}: "${q.excerpt}"`).join('\n'),
    });
  lines.push({ h: 'Next step', t: nextStepFor(item) });
  const others = item.risk.collaborators.filter((c) => c.accountId !== item.successor?.accountId).slice(0, 2);
  if (others.length) lines.push({ h: 'Also knows this', t: others.map((c) => c.displayName).join(', ') });
  if (personalNote) lines.push({ h: `A word from ${owner.displayName}`, t: personalNote });
  return lines;
}

/**
 * Build the whole pack.
 * @param {object} snap { owner, issues, mentions, window, load, now }
 */
export function buildPack(snap) {
  const now = snap.now ?? Date.now();
  const ownerId = snap.owner.accountId;
  const items = (snap.issues || []).map((issue) => ({
    ...issue,
    risk: scoreIssue(issue, { ownerId, window: snap.window, now }),
  }));
  for (const it of items) it.collaborators = it.risk.collaborators;
  suggestSuccessors(items, { load: snap.load, exclude: [ownerId] });
  items.sort((a, b) => b.risk.score - a.risk.score);
  for (const it of items) it.note = handoverNote(it, { owner: snap.owner, window: snap.window });

  // Questions waiting on the owner on issues they don't own (watching or mentioned).
  const elsewhere = (snap.mentions || [])
    .map((issue) => ({ key: issue.key, summary: issue.summary, questions: openQuestionsFor(issue, ownerId) }))
    .filter((m) => m.questions.length);

  const byLevel = Object.fromEntries(RISK_LEVELS.map((r) => [r.level, items.filter((i) => i.risk.level === r.level).length]));
  const successors = new Map();
  for (const it of items)
    if (it.successor)
      successors.set(it.successor.accountId, {
        ...it.successor,
        items: [...(successors.get(it.successor.accountId)?.items || []), it.key],
      });

  return {
    owner: snap.owner,
    window: snap.window,
    generatedAt: new Date(now).toISOString(),
    items,
    elsewhere,
    stats: {
      open: items.length,
      ...byLevel,
      unanswered: items.reduce((n, i) => n + i.risk.questions.length, 0) + elsewhere.reduce((n, m) => n + m.questions.length, 0),
      orphans: items.filter((i) => !i.successor).length,
      dueWhileAway: items.filter((i) => i.risk.reasons.some((r) => /while you're away|Overdue/.test(r.why))).length,
    },
    successors: [...successors.values()].sort((a, b) => b.items.length - a.items.length),
  };
}

/**
 * Rank people who know about a topic across a set of issues (for "who knows X?").
 */
export function whoKnows(issues) {
  const people = new Map();
  for (const issue of issues) {
    const add = (p, pts, role) => {
      if (!p?.accountId || p.accountType === 'app') return;
      const e = people.get(p.accountId) || { accountId: p.accountId, displayName: p.displayName, avatarUrl: p.avatarUrl, score: 0, issues: new Set(), roles: {} };
      e.score += pts;
      e.issues.add(issue.key);
      e.roles[role] = (e.roles[role] || 0) + 1;
      people.set(p.accountId, e);
    };
    if (issue.assignee) add(issue.assignee, issue.statusCategory === 'done' ? 3 : 4, 'assignee');
    if (issue.reporter) add(issue.reporter, 1.5, 'reporter');
    for (const c of issue.comments || []) add(c.author, 1, 'commenter');
    for (const e of issue.changelogAuthors || []) add(e, Math.min(e.count || 1, 5) * 0.5, 'editor');
  }
  return [...people.values()]
    .map((p) => ({ ...p, issues: [...p.issues] }))
    .sort((a, b) => b.score - a.score);
}
