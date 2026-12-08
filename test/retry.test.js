import test from 'node:test';
import assert from 'node:assert/strict';
import { withRetry } from '../src/lib/jira.js';

const reply = (status, text = '') => ({ ok: status < 300, status, headers: { get: () => null }, text: async () => text });

test('withRetry retries a site lock, then succeeds', async () => {
  const seq = [reply(403, '{"message":"Tenant is restricted: migration"}'), reply(200, '{"a":1}')];
  let calls = 0;
  const { res, text } = await withRetry(async () => seq[calls++]);
  assert.equal(calls, 2);
  assert.equal(res.status, 200);
  assert.equal(text, '{"a":1}');
});

test('withRetry does not retry a real permission error', async () => {
  let calls = 0;
  const { res } = await withRetry(async () => { calls++; return reply(403, '{"message":"You do not have permission"}'); });
  assert.equal(calls, 1);
  assert.equal(res.status, 403);
});
