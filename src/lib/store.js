// Persistence in Forge's key-value store (KVS). Values are capped at
// 240 KiB, so packs are slimmed before saving: comment bodies are dropped and
// only the excerpts the UI shows are kept.
import { kvs } from '@forge/kvs';

const MAX_INDEX = 30;

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function slimPack(pack) {
  return {
    ...pack,
    items: pack.items.map(({ comments, changelogAuthors, description, collaborators, ...it }) => ({
      ...it,
      description: description?.slice(0, 280),
      risk: { ...it.risk, collaborators: it.risk.collaborators.slice(0, 5) },
    })),
  };
}

async function pushIndex(key, id) {
  const list = (await kvs.get(key)) || [];
  await kvs.set(key, [id, ...list.filter((x) => x !== id)].slice(0, MAX_INDEX));
}

export async function savePack(pack) {
  const id = pack.id || newId();
  const stored = slimPack({ ...pack, id });
  await kvs.set(`pack:${id}`, stored);
  await pushIndex(`owner:${pack.owner.accountId}`, id);
  if (pack.createdBy && pack.createdBy !== pack.owner.accountId) await pushIndex(`creator:${pack.createdBy}`, id);
  return stored;
}

export const getPack = (id) => kvs.get(`pack:${id}`);

export async function updatePack(id, patch) {
  const pack = await getPack(id);
  if (!pack) throw new Error(`No handover pack ${id}`);
  const next = { ...pack, ...patch };
  await kvs.set(`pack:${id}`, next);
  return next;
}

async function packsFrom(indexKey) {
  const ids = (await kvs.get(indexKey)) || [];
  const packs = await Promise.all(ids.map((id) => getPack(id)));
  return packs.filter(Boolean);
}

export const packsOwnedBy = (accountId) => packsFrom(`owner:${accountId}`);
export const packsCreatedBy = (accountId) => packsFrom(`creator:${accountId}`);
export const packsReceivedBy = (accountId) => packsFrom(`receiver:${accountId}`);

export async function markReceived(accountId, packId) {
  await pushIndex(`receiver:${accountId}`, packId);
}

export async function appendTrail(issueKey, entry) {
  const key = `trail:${issueKey}`;
  const list = (await kvs.get(key)) || [];
  await kvs.set(key, [...list, entry].slice(-50));
}

export const getTrail = async (issueKey) => (await kvs.get(`trail:${issueKey}`)) || [];
