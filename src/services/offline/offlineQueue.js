/**
 * File des actions faites hors connexion (2.6, étape C) : pointages et
 * demandes de congé. Chaque action est chiffrée (PIN) et rejouée dans l'ordre
 * dès le retour du réseau, avec un identifiant unique (en-tête
 * Idempotency-Key + client_event_id) pour qu'un double envoi n'ait aucun effet.
 */
import { offlineState } from "./offlineState.js";
import { STORES, allEntries, deleteKeys, runStore } from "./offlineDb.js";
import { isUnlockedFor, openJson, sealJson } from "./offlineCrypto.js";

export const QUEUE_KINDS = ["attendance", "leave"];

export function newEventId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const bytes = new Uint8Array(16);
  c.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function entriesFor(userId) {
  return (await allEntries(STORES.queue))
    .filter((e) => String(e.userId) === String(userId))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** Met à jour les compteurs affichés (aucun déchiffrement nécessaire). */
export async function refreshQueueCounts(userId) {
  const entries = userId ? await entriesFor(userId) : [];
  offlineState.queuePending = entries.filter((e) => e.status === "pending").length;
  offlineState.queueFailed = entries.filter((e) => e.status === "failed").length;
  return entries;
}

/**
 * Ajoute une action à la file.
 * @param {string|number} userId
 * @param {{ id?: string, kind: string, url: string, body: object, label?: string }} action
 * @returns {Promise<string|null>} identifiant, ou null si le PIN n'est pas saisi.
 */
export async function enqueueAction(userId, action) {
  if (!isUnlockedFor(userId) || !QUEUE_KINDS.includes(action.kind)) return null;
  const id = action.id || newEventId();
  const payload = await sealJson({ url: action.url, body: action.body, label: action.label || "" });
  if (!payload) return null;

  await runStore(STORES.queue, "readwrite", (store) =>
    store.put({ id, userId: String(userId), kind: action.kind, createdAt: new Date().toISOString(), status: "pending", error: null, payload }),
  );
  await refreshQueueCounts(userId);
  return id;
}

/**
 * Actions de l'utilisateur, déchiffrées (vide si verrouillé).
 * @returns {Promise<Array<{ id: string, kind: string, createdAt: string, status: string, error: string|null, url: string, body: object, label: string }>>}
 */
export async function listActions(userId, { kind } = {}) {
  if (!isUnlockedFor(userId)) return [];
  const out = [];
  for (const entry of await entriesFor(userId)) {
    if (kind && entry.kind !== kind) continue;
    const payload = await openJson(entry.payload);
    if (!payload) continue;
    out.push({ id: entry.id, kind: entry.kind, createdAt: entry.createdAt, status: entry.status, error: entry.error, ...payload });
  }
  return out;
}

export async function discardAction(userId, id) {
  const entry = (await entriesFor(userId)).find((e) => e.id === id);
  if (entry) await deleteKeys(STORES.queue, [id]);
  await refreshQueueCounts(userId);
}

async function markFailed(entry, message) {
  await runStore(STORES.queue, "readwrite", (store) => store.put({ ...entry, status: "failed", error: message }));
}

function serverMessage(error) {
  const data = error?.response?.data;
  const first = data?.errors ? Object.values(data.errors).flat()[0] : null;
  return String(first || data?.message || `Erreur ${error?.response?.status || ""}`).slice(0, 300);
}

let flushing = null;

/**
 * Envoie les actions en attente, dans l'ordre. S'arrête au premier problème
 * de réseau ou d'indisponibilité du serveur (on réessaiera plus tard) ; un
 * refus métier (4xx) est conservé en « échec » pour être montré à l'agent.
 *
 * @param {(entry: { url: string, body: object, id: string, kind: string }) => Promise<unknown>} send
 * @returns {Promise<{ sent: number, failed: number, remaining: number }>}
 */
export function flushQueue(userId, send) {
  if (flushing) return flushing;
  flushing = (async () => {
    const result = { sent: 0, failed: 0, remaining: 0 };
    if (!isUnlockedFor(userId)) return result;

    for (const entry of await entriesFor(userId)) {
      if (entry.status !== "pending") continue;
      const payload = await openJson(entry.payload);
      if (!payload) continue;

      try {
        await send({ id: entry.id, kind: entry.kind, url: payload.url, body: payload.body });
        await deleteKeys(STORES.queue, [entry.id]);
        result.sent += 1;
      } catch (error) {
        const status = error?.response?.status;
        if (status && status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429) {
          await markFailed(entry, serverMessage(error));
          result.failed += 1;
          continue;
        }
        break;
      }
    }

    const left = await refreshQueueCounts(userId);
    result.remaining = left.filter((e) => e.status === "pending").length;
    return result;
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Vide la file (déconnexion volontaire, PIN épuisé). */
export async function clearQueue() {
  await runStore(STORES.queue, "readwrite", (store) => store.clear());
  offlineState.queuePending = 0;
  offlineState.queueFailed = 0;
}
