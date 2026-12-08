// Demo data for running the desk outside Jira (local preview and video
// recording). Packs are built by Baton's real engine from these fixtures.
import { buildPack, whoKnows, handoverNote } from '../../../src/lib/engine.js';

const av = (seed, bg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="24" fill="${bg}"/><text x="24" y="31" font-family="Georgia" font-size="20" font-weight="700" text-anchor="middle" fill="#1d1b17">${seed}</text></svg>`,
  )}`;

export const PEOPLE = {
  ada: { accountId: 'ada', displayName: 'Ada Obi', avatarUrl: av('A', '#f2b134') },
  tunde: { accountId: 'tunde', displayName: 'Tunde Bello', avatarUrl: av('T', '#4d9de0') },
  kemi: { accountId: 'kemi', displayName: 'Kemi Adeyemi', avatarUrl: av('K', '#5fbf9f') },
  zara: { accountId: 'zara', displayName: 'Zara Musa', avatarUrl: av('Z', '#e4572e') },
  femi: { accountId: 'femi', displayName: 'Femi Okafor', avatarUrl: av('F', '#c9b6e4') },
  lena: { accountId: 'lena', displayName: 'Lena Hart', avatarUrl: av('L', '#f6a6b2') },
};
const P = PEOPLE;

const c = (id, who, created, text, mentions = []) => ({ id, author: P[who], created, text, mentions });
const SITE = 'https://acme-payments.atlassian.net';

export const ISSUES = [
  {
    key: 'PAY-214', summary: 'Switch card payouts to the new settlement webhook', type: 'Story', status: 'In Progress', statusCategory: 'indeterminate',
    priority: 'Highest', dueDate: '2026-12-22', updated: '2026-12-17T16:20:00Z', projectKey: 'PAY', projectName: 'Payments', assignee: P.ada, reporter: P.kemi,
    links: [{ type: 'Blocks', direction: 'outward', key: 'PAY-219', summary: 'Year-end payout reconciliation', statusCategory: 'new' }],
    comments: [
      c('1', 'tunde', '2026-12-15T10:00:00Z', 'Staging run passed with the new signature check. Two retries on timeout, worth a look.'),
      c('2', 'ada', '2026-12-15T12:00:00Z', 'Retries are expected, the provider sandbox is slow.'),
      c('3', 'tunde', '2026-12-17T09:10:00Z', '@Ada Obi are we still flipping prod on the 22nd, and who signs off the rollout if you are out?', ['ada']),
    ],
    changelogAuthors: [{ ...P.tunde, count: 4 }, { ...P.kemi, count: 2 }],
  },
  {
    key: 'PAY-201', summary: 'Rotate the payout API keys before the audit freeze', type: 'Task', status: 'To Do', statusCategory: 'new',
    priority: 'High', dueDate: '2026-12-30', updated: '2026-12-10T08:00:00Z', projectKey: 'PAY', projectName: 'Payments', assignee: P.ada, reporter: P.zara,
    links: [], comments: [c('1', 'zara', '2026-12-09T08:00:00Z', '@Ada Obi can you confirm which vault path the old keys live in?', ['ada'])],
    changelogAuthors: [{ ...P.zara, count: 1 }],
  },
  {
    key: 'PAY-188', summary: 'Flaky FX rate cache on the checkout page', type: 'Bug', status: 'In Review', statusCategory: 'indeterminate',
    priority: 'Medium', dueDate: null, updated: '2026-12-16T11:00:00Z', projectKey: 'PAY', projectName: 'Payments', assignee: P.ada, reporter: P.femi,
    links: [], comments: [c('1', 'femi', '2026-12-12T11:00:00Z', 'Reproduced on Safari only, cache key misses the locale.'), c('2', 'kemi', '2026-12-16T11:00:00Z', 'Reviewed, one nit on the TTL.')],
    changelogAuthors: [{ ...P.femi, count: 2 }, { ...P.kemi, count: 1 }],
  },
  {
    key: 'OPS-77', summary: 'Runbook for the payout provider incident line', type: 'Task', status: 'To Do', statusCategory: 'new',
    priority: 'Low', dueDate: null, updated: '2026-11-02T08:00:00Z', projectKey: 'OPS', projectName: 'Operations', assignee: P.ada, reporter: P.ada,
    links: [], comments: [], changelogAuthors: [],
  },
  {
    key: 'PAY-219', summary: 'Year-end payout reconciliation report', type: 'Story', status: 'To Do', statusCategory: 'new',
    priority: 'High', dueDate: '2027-01-03', updated: '2026-12-14T10:00:00Z', projectKey: 'PAY', projectName: 'Payments', assignee: P.ada, reporter: P.lena,
    links: [{ type: 'Blocks', direction: 'inward', key: 'PAY-214', summary: 'Switch card payouts to the new settlement webhook', statusCategory: 'indeterminate' }],
    comments: [c('1', 'lena', '2026-12-14T10:00:00Z', 'Finance needs this by the 3rd for the close.')],
    changelogAuthors: [{ ...P.lena, count: 1 }, { ...P.kemi, count: 1 }],
  },
  {
    key: 'PAY-176', summary: 'Copy tweaks for the refund email', type: 'Task', status: 'To Do', statusCategory: 'new',
    priority: 'Lowest', dueDate: null, updated: '2026-12-01T10:00:00Z', projectKey: 'PAY', projectName: 'Payments', assignee: P.ada, reporter: P.zara,
    links: [], comments: [], changelogAuthors: [{ ...P.zara, count: 1 }],
  },
].map((i) => ({ ...i, url: `${SITE}/browse/${i.key}`, created: '2026-11-20T10:00:00Z', labels: [] }));

const MENTIONS = [
  {
    key: 'WEB-342', summary: 'New pricing page goes live', comments: [c('1', 'lena', '2026-12-16T15:00:00Z', '@Ada Obi does the payout fee copy need legal review?', ['ada'])],
  },
];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const packs = new Map();
let trail = [];

export const mockApi = {
  async bootstrap() {
    await delay(250);
    return {
      me: P.ada,
      site: SITE,
      recent: [...packs.values()].map((p) => ({ id: p.id, owner: p.owner, window: p.window, status: p.status, stats: p.stats, generatedAt: p.generatedAt })),
      inherited: inherited('tunde'),
    };
  },
  async searchUsers({ query }) {
    await delay(120);
    const q = (query || '').toLowerCase();
    return Object.values(P).filter((p) => p.displayName.toLowerCase().includes(q));
  },
  async preparePack({ accountId, from, until }) {
    await delay(1600);
    const owner = P[accountId] || P.ada;
    const pack = buildPack({
      owner,
      issues: ISSUES,
      mentions: MENTIONS,
      window: { from, until },
      load: { tunde: 4, kemi: 9, zara: 3, femi: 6, lena: 5 },
      now: Date.parse('2026-12-18T09:00:00Z'),
    });
    const id = `demo-${Math.random().toString(36).slice(2, 7)}`;
    const stored = { ...pack, id, status: 'draft', site: SITE };
    packs.set(id, stored);
    return stored;
  },
  async getPack({ id }) {
    return packs.get(id);
  },
  async listSpaces() {
    return [{ id: '1', key: 'PAY', name: 'Payments team' }, { id: '2', key: 'ENG', name: 'Engineering handbook' }];
  },
  async passBaton({ id, assignments = {}, notes = {}, spaceId }) {
    await delay(1800);
    const pack = packs.get(id);
    const results = pack.items.map((it) => {
      const to = it.key in assignments ? assignments[it.key] : it.successor?.accountId;
      if (!to) return { key: it.key, status: 'skipped', reason: 'No successor chosen' };
      trail.push({ key: it.key, at: new Date().toISOString(), from: pack.owner, to: P[to], note: handoverNote(it, { owner: pack.owner, window: pack.window, personalNote: notes[it.key] }) });
      return { key: it.key, status: 'passed', to: P[to].displayName, toId: to };
    });
    const next = { ...pack, status: 'passed', results, notes, passedAt: new Date().toISOString(), page: spaceId ? { url: `${SITE}/wiki/spaces/PAY/pages/9001` } : null };
    packs.set(id, next);
    return next;
  },
  async whoKnows({ topic }) {
    await delay(700);
    const q = (topic || '').toLowerCase();
    const hits = ISSUES.filter((i) => `${i.key} ${i.summary} ${i.comments.map((x) => x.text).join(' ')}`.toLowerCase().includes(q.split(' ')[0] || ''));
    const people = whoKnows(hits.length ? hits : ISSUES).slice(0, 6);
    return { topic, searched: hits.length || ISSUES.length, people: people.map((p) => ({ ...p, score: Math.round(p.score * 10) / 10 })) };
  },
  async issueTrail({ issueKey }) {
    await delay(300);
    const issue = ISSUES.find((i) => i.key === issueKey) || ISSUES[0];
    return {
      key: issue.key,
      summary: issue.summary,
      assignee: P.tunde,
      handoffs: [{ at: '2026-11-20T10:00:00Z', by: 'Kemi Adeyemi', from: null, to: 'Ada Obi' }],
      trail: trail.filter((t) => t.key === issue.key).length
        ? trail.filter((t) => t.key === issue.key)
        : [{ at: '2026-12-19T08:30:00Z', from: P.ada, to: P.tunde, risk: 'critical', until: '2027-01-05', note: [{ h: 'Next step', t: 'Answer Tunde Bello first' }, { h: 'Waiting on an answer', t: 'Tunde Bello: "are we still flipping prod on the 22nd?"' }, { h: 'A word from Ada Obi', t: 'Rollback script is in the repo README. Ping Kemi for the prod flag.' }] }],
      questions: [],
    };
  },
};

// ?demo&as=tunde mirrors the live demo-site handover (Daniel to Tunde, Dec 8) for recordings.
const DANIEL = { accountId: 'daniel', displayName: 'Daniel Nwachukwu Chigozirim', avatarUrl: av('D', '#2f8f5b') };
const LIVE = 'https://devdanny.atlassian.net';
function inheritedByTunde() {
  return [{
    id: 'demo-live', from: DANIEL, window: { from: '2026-12-20', until: '2027-01-05' }, passedAt: '2026-12-08T00:20:00Z',
    items: [
      { key: 'PAY-1', summary: 'Switch card payouts to the new settlement webhook', url: `${LIVE}/browse/PAY-1`, risk: 'critical',
        note: [
          { h: 'Where it stands', t: 'In Progress. Last touched 2026-12-07.' },
          { h: 'Why it matters', t: 'Highest priority · Due 2026-12-22, while Daniel is away · Blocks PAY-5 · 1 unanswered question' },
          { h: 'Next step', t: 'Answer Tunde Bello first' },
          { h: 'A word from Daniel Nwachukwu Chigozirim', t: 'Rollback script is in the README. Ping Kemi for the prod flag.' },
        ],
        questions: [] },
      { key: 'PAY-4', summary: 'Flaky alert on settlement queue depth', url: `${LIVE}/browse/PAY-4`, risk: 'calm',
        note: [
          { h: 'Where it stands', t: 'In Progress. Last touched 2026-12-08.' },
          { h: 'Why it matters', t: 'Medium priority · Mid-flight (In Progress)' },
          { h: 'Next step', t: 'Pick it up where it is (In Progress)' },
        ],
        questions: [] },
    ],
  }];
}

function inherited() {
  if (new URLSearchParams(location.search).get('as') === 'tunde') return inheritedByTunde();
  return [
    {
      id: 'demo-past',
      from: P.zara,
      window: { from: '2026-12-01', until: '2026-12-12' },
      passedAt: '2026-11-30T17:00:00Z',
      items: [
        { key: 'PAY-150', summary: 'Chargeback dispute export for Stripe', url: `${SITE}/browse/PAY-150`, risk: 'watch', note: [{ h: 'Next step', t: 'Export runs nightly; check the 02:00 job' }, { h: 'A word from Zara Musa', t: 'Ignore the warning about the old bucket, it is harmless.' }], questions: [] },
        { key: 'PAY-163', summary: 'Merchant onboarding KYC retries', url: `${SITE}/browse/PAY-163`, risk: 'critical', note: [{ h: 'Waiting on an answer', t: 'Femi Okafor: "do we retry on 429 or back off?"' }], questions: [{ from: P.femi, excerpt: 'do we retry on 429 or back off?' }] },
      ],
    },
  ];
}
