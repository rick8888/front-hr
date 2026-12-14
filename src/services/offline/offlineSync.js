/**
 * Synchronisation du mode hors-ligne : envoi de la file au retour du réseau
 * et préchargement des derniers bulletins après déverrouillage.
 */
import { watch } from "vue";
import apiClient from "../api.js";
import { offlineState } from "./offlineState.js";
import { MAX_CACHED_PDFS, currentUser, isOfflineEligible } from "./offlineCache.js";
import { isUnlockedFor } from "./offlineCrypto.js";
import { flushQueue, refreshQueueCounts } from "./offlineQueue.js";

/** Envoi d'une action de la file : l'heure du téléphone à l'envoi permet au serveur de recaler son horloge. */
function sendQueued(entry) {
  const body = entry.kind === "attendance"
    ? { ...entry.body, device_now: new Date().toISOString() }
    : entry.body;
  return apiClient.post(entry.url, body, { headers: { "Idempotency-Key": entry.id } });
}

/** Envoie les actions en attente de l'utilisateur connecté. */
export async function syncNow() {
  const user = currentUser();
  if (!isOfflineEligible(user) || !isUnlockedFor(user.id)) return null;
  const result = await flushQueue(user.id, sendQueued);
  if (result.sent > 0 && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("bravo:offline-synced", { detail: result }));
  }
  return result;
}

/**
 * Garde sur le téléphone les PDF des derniers bulletins, pour qu'ils soient
 * consultables hors connexion sans avoir été ouverts au préalable.
 */
export async function prefetchLatestPayslips() {
  const user = currentUser();
  if (!isOfflineEligible(user) || !isUnlockedFor(user.id) || !offlineState.online) return;
  try {
    const { data } = await apiClient.get("/self-service/payslips");
    const body = data?.data ?? data ?? {};
    const items = Array.isArray(body.items) ? body.items : Array.isArray(body) ? body : [];
    for (const item of items.slice(0, MAX_CACHED_PDFS).reverse()) {
      if (item?.id) await apiClient.get(`/self-service/payslips/${item.id}/pdf`, { responseType: "blob" });
    }
  } catch {
    // Best effort : sans réseau ou sans bulletin, rien à précharger.
  }
}

/** À appeler après la saisie du PIN. */
export async function afterUnlock() {
  const user = currentUser();
  if (user?.id) await refreshQueueCounts(user.id);
  await syncNow();
  prefetchLatestPayslips();
}

let started = false;

export function startOfflineSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("online", () => {
    syncNow();
  });
  // Une réponse du serveur après une coupure : on vide la file.
  watch(
    () => offlineState.online,
    (online) => {
      if (online && offlineState.queuePending > 0) syncNow();
    },
  );
}
