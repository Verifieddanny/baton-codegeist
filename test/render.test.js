import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handoverPageStorage } from '../src/lib/render.js';

const owner = { accountId: 'ada', displayName: 'Ada Obi' };
const item = (key, passed, successor) => ({
  key,
  summary: `Summary ${key}`,
  passed,
  successor,
  risk: { level: 'watch', label: 'Needs a clear note' },
  note: [{ h: 'Next step', t: 'Do the thing' }],
});

test('page lists only passed items as handed over, the rest as staying', () => {
  const pack = {
    owner,
    window: { from: '2026-12-20', until: '2027-01-05' },
    generatedAt: '2026-12-08T10:00:00Z',
    stats: { open: 3, critical: 0, watch: 3, calm: 0, unanswered: 0, dueWhileAway: 0, orphans: 0 },
    successors: [{ accountId: 'tunde', displayName: 'Tunde Bello', items: ['PAY-1'] }],
    items: [item('PAY-1', true, { accountId: 'tunde', displayName: 'Tunde Bello' }), item('PAY-2', false, { accountId: 'kemi', displayName: 'Kemi' }), item('PAY-3', false)],
    elsewhere: [],
  };
  const html = handoverPageStorage(pack, { site: 'https://x.atlassian.net' });
  assert.match(html, /handed over 1 of 3 open items/);
  const [handed, staying] = html.split('<h2>Staying with Ada Obi</h2>');
  assert.match(handed, /PAY-1/);
  assert.doesNotMatch(handed, /PAY-2|PAY-3/);
  assert.match(staying, /PAY-2/);
  assert.match(staying, /PAY-3/);
  assert.doesNotMatch(html, /Kemi/);
});
