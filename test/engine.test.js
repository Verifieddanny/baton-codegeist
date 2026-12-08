import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPack, openQuestionsFor, collaboratorsOf, whoKnows, riskLevel } from '../src/lib/engine.js';
import { normalizeIssue, adfToText } from '../src/lib/normalize.js';
import { handoverCommentAdf, handoverPageStorage } from '../src/lib/render.js';

const ADA = { accountId: 'ada', displayName: 'Ada Obi' };
const KEMI = { accountId: 'kemi', displayName: 'Kemi Ade' };
const TUNDE = { accountId: 'tunde', displayName: 'Tunde Bello' };
const BOT = { accountId: 'bot', displayName: 'Automation', accountType: 'app' };
const NOW = Date.parse('2026-12-18T09:00:00Z');
const WINDOW = { from: '2026-12-19', until: '2027-01-05' };

const adf = (...parts) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: parts.map((p) => (typeof p === 'string' ? { type: 'text', text: p } : { type: 'mention', attrs: { id: p.accountId, text: `@${p.displayName}` } })) }],
});

const rawIssue = (key, over = {}) => ({
  key,
  id: key.replace(/\D/g, ''),
  fields: {
    summary: `Summary of ${key}`,
    issuetype: { name: 'Task' },
    status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
    priority: { name: 'Medium' },
    duedate: null,
    created: '2026-11-01T10:00:00.000+0000',
    updated: '2026-12-15T10:00:00.000+0000',
    project: { key: 'PAY', name: 'Payments' },
    assignee: ADA,
    reporter: KEMI,
    issuelinks: [],
    comment: { comments: [] },
    ...over,
  },
  changelog: { histories: [] },
});

test('adfToText pulls text and mentions out of ADF', () => {
  const { text, mentions } = adfToText(adf('Hey ', ADA, ' can you confirm the webhook secret?'));
  assert.match(text, /can you confirm the webhook secret/);
  assert.deepEqual(mentions, ['ada']);
});

test('open questions: a mention with no later reply from the owner', () => {
  const issue = normalizeIssue(
    rawIssue('PAY-1', {
      comment: {
        comments: [
          { id: '1', author: KEMI, created: '2026-12-10T10:00:00.000+0000', body: adf(ADA, ' which env?') },
          { id: '2', author: ADA, created: '2026-12-11T10:00:00.000+0000', body: adf('staging') },
          { id: '3', author: TUNDE, created: '2026-12-12T10:00:00.000+0000', body: adf(ADA, ' who signs off the rollout?') },
        ],
      },
    }),
  );
  const qs = openQuestionsFor(issue, 'ada');
  assert.equal(qs.length, 1);
  assert.equal(qs[0].from.displayName, 'Tunde Bello');
  assert.match(qs[0].excerpt, /signs off/);
});

test('collaborators exclude the owner and bots, and rank by involvement', () => {
  const issue = normalizeIssue(
    rawIssue('PAY-2', {
      comment: {
        comments: [
          { id: '1', author: TUNDE, created: '2026-12-10T10:00:00.000+0000', body: adf('a') },
          { id: '2', author: TUNDE, created: '2026-12-11T10:00:00.000+0000', body: adf('b') },
          { id: '3', author: BOT, created: '2026-12-11T10:00:00.000+0000', body: adf('bot') },
          { id: '4', author: ADA, created: '2026-12-12T10:00:00.000+0000', body: adf('mine') },
        ],
      },
    }),
  );
  const people = collaboratorsOf(issue, 'ada');
  assert.deepEqual(people.map((p) => p.accountId), ['tunde', 'kemi']);
});

test('buildPack ranks risk, suggests successors and spreads the load', () => {
  const issues = [
    // Highest priority, due while away, blocks another issue, unanswered question.
    rawIssue('PAY-10', {
      priority: { name: 'Highest' },
      duedate: '2026-12-22',
      issuelinks: [{ type: { name: 'Blocks', outward: 'blocks' }, outwardIssue: { key: 'PAY-11', fields: { status: { statusCategory: { key: 'new' } } } } }],
      comment: { comments: [{ id: '1', author: TUNDE, created: '2026-12-16T10:00:00.000+0000', body: adf(ADA, ' are we live on the 22nd?') }] },
    }),
    // Low and quiet, nobody else involved (reporter is the owner).
    rawIssue('PAY-12', {
      priority: { name: 'Low' },
      status: { name: 'To Do', statusCategory: { key: 'new' } },
      updated: '2026-11-01T10:00:00.000+0000',
      reporter: ADA,
    }),
    // Medium, Tunde and Kemi both involved.
    rawIssue('PAY-13', {
      comment: { comments: [{ id: '1', author: TUNDE, created: '2026-12-01T10:00:00.000+0000', body: adf('looks good') }] },
    }),
  ].map((r) => normalizeIssue(r));

  const pack = buildPack({ owner: ADA, issues, window: WINDOW, now: NOW, load: { tunde: 3, kemi: 12 } });

  assert.equal(pack.items[0].key, 'PAY-10');
  assert.equal(pack.items[0].risk.level, 'critical');
  assert.ok(pack.items[0].risk.reasons.some((r) => /while you're away/.test(r.why)));
  assert.ok(pack.items[0].risk.reasons.some((r) => /Blocks PAY-11/.test(r.why)));
  assert.equal(pack.items[0].successor.accountId, 'tunde');

  const orphan = pack.items.find((i) => i.key === 'PAY-12');
  assert.equal(orphan.successor, null);
  assert.ok(orphan.risk.reasons.some((r) => /Nobody else/.test(r.why)));

  // Tunde already got PAY-10, so Kemi should pick up PAY-13 (load spreading).
  const pay13 = pack.items.find((i) => i.key === 'PAY-13');
  assert.ok(pay13.successor, 'PAY-13 has a successor');

  assert.equal(pack.stats.open, 3);
  assert.equal(pack.stats.unanswered, 1);
  assert.equal(pack.stats.orphans, 1);
  assert.equal(pack.stats.dueWhileAway, 1);
  assert.ok(pack.items.every((i) => Array.isArray(i.note) && i.note.length >= 2));
});

test('riskLevel thresholds', () => {
  assert.equal(riskLevel(80).level, 'critical');
  assert.equal(riskLevel(40).level, 'watch');
  assert.equal(riskLevel(3).level, 'calm');
});

test('whoKnows ranks assignees, reporters and commenters', () => {
  const issues = [
    normalizeIssue(rawIssue('PAY-20', { comment: { comments: [{ id: '1', author: TUNDE, created: '2026-12-01T10:00:00.000+0000', body: adf('x') }] } })),
    normalizeIssue(rawIssue('PAY-21', { assignee: TUNDE, status: { name: 'Done', statusCategory: { key: 'done' } } })),
    normalizeIssue(rawIssue('PAY-22', { assignee: TUNDE, reporter: TUNDE })),
  ];
  const ranked = whoKnows(issues);
  assert.equal(ranked[0].accountId, 'tunde');
  assert.deepEqual(ranked[0].issues.sort(), ['PAY-20', 'PAY-21', 'PAY-22']);
});

test('renderers produce a valid ADF panel and Confluence storage', () => {
  const issues = [normalizeIssue(rawIssue('PAY-30', { comment: { comments: [{ id: '1', author: TUNDE, created: '2026-12-01T10:00:00.000+0000', body: adf('<script>') }] } }))];
  const pack = buildPack({ owner: ADA, issues, window: WINDOW, now: NOW });
  const doc = handoverCommentAdf(pack.items[0], { owner: ADA, successor: pack.items[0].successor, window: WINDOW, packUrl: 'https://x/y' });
  assert.equal(doc.type, 'doc');
  assert.equal(doc.content[0].type, 'panel');
  assert.ok(JSON.stringify(doc).includes('"type":"mention"'));
  const html = handoverPageStorage(pack, { site: 'https://acme.atlassian.net' });
  assert.match(html, /<h3><a href="https:\/\/acme.atlassian.net\/browse\/PAY-30">/);
  assert.doesNotMatch(html, /<script>/);
});

test("Baton's own handover comment is not an unanswered question", async () => {
  const { openQuestionsFor } = await import('../src/lib/engine.js');
  const issue = {
    comments: [
      { id: '1', author: { accountId: 'ada' }, created: '2026-12-08T10:00:00Z', mentions: ['tunde'], text: '🏃 Baton passed from Ada Obi to @Tunde Bello, while Ada is away.' },
      { id: '2', author: { accountId: 'kemi' }, created: '2026-12-08T11:00:00Z', mentions: ['tunde'], text: '@Tunde Bello can you check the flag?' },
    ],
  };
  const qs = openQuestionsFor(issue, 'tunde');
  assert.deepEqual(qs.map((q) => q.commentId), ['2']);
});
