// Forge entry points: Custom UI resolvers, plus the actions shared by the
// Rovo agent and the rovo:mcp server.
import ResolverModule from '@forge/resolver';

// CommonJS interop: Node ESM sees the module object, bundlers see the class.
const Resolver = ResolverModule.default ?? ResolverModule;
import * as service from './lib/service.js';
import * as jira from './lib/jira.js';
import * as store from './lib/store.js';

// ---------------------------------------------------------------- UI resolvers

const resolver = new Resolver();
const caller = (req) => req.context.accountId;

const wrap = (fn) => async (req) => {
  try {
    return { ok: true, data: await fn(req.payload || {}, req) };
  } catch (e) {
    console.error(e);
    return { ok: false, error: e.message || String(e) };
  }
};

resolver.define('bootstrap', wrap(async (_p, req) => {
  const me = await jira.myself();
  const [owned, created, inherited, site] = await Promise.all([
    store.packsOwnedBy(me.accountId),
    store.packsCreatedBy(me.accountId),
    service.inheritedBy(me.accountId),
    jira.siteUrl(),
  ]);
  const recent = [...owned, ...created]
    .filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i)
    .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))
    .slice(0, 8)
    .map((p) => ({ id: p.id, owner: p.owner, window: p.window, status: p.status, stats: p.stats, generatedAt: p.generatedAt }));
  return { me, site, recent, inherited, accountId: caller(req) };
}));

resolver.define('searchUsers', wrap(({ query }) => jira.searchUsers(query || '')));
resolver.define('preparePack', wrap(({ accountId, from, until }, req) =>
  service.preparePack({ who: accountId, from, until, callerId: caller(req) })));
resolver.define('getPack', wrap(({ id }) => store.getPack(id)));
resolver.define('passBaton', wrap(({ id, assignments, notes, spaceId }, req) =>
  service.passBaton({ packId: id, assignments, notes, spaceId, callerId: caller(req) })));
resolver.define('listSpaces', wrap(() => jira.listSpaces()));
resolver.define('whoKnows', wrap(({ topic }) => service.whoKnowsAbout(topic)));
resolver.define('issueTrail', wrap(({ issueKey }) => service.issueTrail(issueKey)));

export const handler = resolver.getDefinitions();

// ---------------------------------------------------------------- actions (Rovo agent + MCP tools)

const actor = (context) => context?.principal?.accountId;
const issueKeyFrom = (payload) => {
  const fromInput = String(payload.issueKey || '').trim().toUpperCase();
  if (/^[A-Z][A-Z0-9_]+-\d+$/.test(fromInput)) return fromInput;
  return payload.context?.jira?.issueKey || null;
};

const summarizePack = (pack) => ({
  packId: pack.id,
  owner: pack.owner.displayName,
  away: pack.window,
  status: pack.status,
  stats: pack.stats,
  openInBaton: service.deskUrl(pack.site, pack.id),
  items: pack.items.map((it) => ({
    key: it.key,
    summary: it.summary,
    url: it.url,
    status: it.status,
    risk: `${it.risk.level} (${it.risk.score}/100)`,
    why: it.risk.reasons.map((r) => r.why),
    suggestedSuccessor: it.successor?.displayName || 'nobody obvious, needs a decision',
    alternatives: (it.candidates || []).slice(1, 3).map((c) => c.displayName),
    unansweredQuestions: it.risk.questions.map((q) => `${q.from?.displayName}: ${q.excerpt}`),
    nextStep: it.note?.find((s) => s.h === 'Next step')?.t,
  })),
  questionsElsewhere: pack.elsewhere.flatMap((m) => m.questions.map((q) => `${m.key}: ${q.from?.displayName} asked "${q.excerpt}"`)),
});

const act = (fn) => async (payload, context) => {
  try {
    return await fn(payload || {}, context);
  } catch (e) {
    console.error(e);
    return { error: e.message || String(e) };
  }
};

export const prepareHandoverAction = act(async (payload, context) =>
  summarizePack(await service.preparePack({
    who: payload.person,
    from: payload.awayFrom,
    until: payload.awayUntil,
    callerId: actor(context),
  })));

export const passBatonAction = act(async (payload, context) => {
  if (String(payload.confirm).toLowerCase() !== 'true' && payload.confirm !== true)
    return { error: 'Not passed. Ask the user to confirm, then call again with confirm = true.' };
  const only = String(payload.issueKeys || '').split(/[\s,]+/).filter(Boolean);
  const pack = await service.passBaton({ packId: payload.packId, callerId: actor(context), only });
  return { packId: pack.id, status: pack.status, results: pack.results, page: pack.page?.url };
});

export const whatWasLeftAction = act(async (payload, context) => {
  const me = actor(context);
  let packs = await service.inheritedBy(me);
  if (payload.fromPerson) {
    const from = await jira.resolvePerson(payload.fromPerson);
    packs = packs.filter((p) => p.from.accountId === from.accountId);
  }
  if (!packs.length) return { message: 'Nothing has been handed to you through Baton yet.' };
  return packs;
});

export const whoKnowsAction = act(async (payload) => {
  const key = issueKeyFrom(payload);
  return service.whoKnowsAbout(payload.topic || key);
});

export const issueTrailAction = act(async (payload) => {
  const key = issueKeyFrom(payload);
  if (!key) return { error: 'Which issue? Give me an issue key like PAY-12.' };
  return service.issueTrail(key);
});
