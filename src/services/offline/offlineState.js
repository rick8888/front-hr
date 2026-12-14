import { reactive } from "vue";

/**
 * État réseau partagé : connexion détectée par le navigateur et par les
 * réponses de l'API, et date des données affichées depuis le cache.
 */
export const offlineState = reactive({
  online: typeof navigator === "undefined" ? true : navigator.onLine !== false,
  /** Date ISO des plus anciennes données affichées depuis le cache, ou null. */
  staleSince: null,
  /** Actions faites hors connexion, en attente d'envoi. */
  queuePending: 0,
  /** Actions refusées par le serveur lors de l'envoi différé. */
  queueFailed: 0,
});

export function markOnline() {
  offlineState.online = true;
  offlineState.staleSince = null;
}

export function markOffline() {
  offlineState.online = false;
}

/** Données servies depuis le cache : on retient la plus ancienne date affichée. */
export function markServedFromCache(cachedAt) {
  offlineState.online = false;
  if (!offlineState.staleSince || String(cachedAt) < String(offlineState.staleSince)) {
    offlineState.staleSince = cachedAt;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    offlineState.online = true;
  });
  window.addEventListener("offline", markOffline);
}
