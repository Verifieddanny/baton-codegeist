// One door to the backend. Inside Jira this goes through Forge's bridge;
// outside it (local preview, recordings) it falls back to the demo data.
export const inForge = typeof window !== 'undefined' && window.self !== window.top && !new URLSearchParams(location.search).has('demo');

let bridge;
async function getBridge() {
  bridge ||= await import('@forge/bridge');
  return bridge;
}

export async function call(name, payload = {}) {
  if (!inForge) {
    const { mockApi } = await import('./mock.js');
    return mockApi[name](payload);
  }
  const { invoke } = await getBridge();
  const res = await invoke(name, payload);
  if (!res?.ok) throw new Error(res?.error || `${name} failed`);
  return res.data;
}

export async function getContext() {
  if (!inForge) {
    const params = new URLSearchParams(location.search);
    return { moduleKey: params.get('module') || 'baton-desk', extension: { issue: { key: params.get('issue') || 'PAY-214' } }, siteUrl: 'https://acme-payments.atlassian.net' };
  }
  const { view } = await getBridge();
  return view.getContext();
}

export async function enableTheme() {
  if (!inForge) return;
  const { view } = await getBridge();
  try {
    await view.theme.enable();
  } catch {
    /* older hosts: stay on the light theme */
  }
}

export async function openUrl(url) {
  if (!inForge) return window.open(url, '_blank', 'noopener');
  const { router } = await getBridge();
  return router.open(url);
}

export async function openRovo(prompt) {
  if (!inForge) return null;
  const { rovo } = await getBridge();
  return rovo?.open?.({ type: 'forge', agentName: 'Baton', agentKey: 'baton-agent', prompt });
}

/** The pack id from a deep link like /jira/apps/<app>/<env>/pack/<id>. */
export async function linkedPackId() {
  if (!inForge) return new URLSearchParams(location.search).get('pack');
  try {
    const { view } = await getBridge();
    const history = await view.createHistory();
    return history.location.pathname.match(/\/pack\/([^/]+)/)?.[1] || null;
  } catch {
    return null;
  }
}
