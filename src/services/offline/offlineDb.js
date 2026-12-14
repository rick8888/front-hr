/**
 * Base IndexedDB du mode hors-ligne : lectures en cache (« responses ») et
 * actions en attente d'envoi (« queue »). Tout y est chiffré par le code PIN
 * (voir offlineCrypto.js), à l'exception des métadonnées techniques.
 */

const DB_NAME = "bravo-rh-offline";
const DB_VERSION = 2;

export const STORES = {
  responses: "responses",
  queue: "queue",
};

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        // Version 1 : réponses stockées en clair → on repart d'un cache vide.
        if (db.objectStoreNames.contains(STORES.responses)) {
          db.deleteObjectStore(STORES.responses);
        }
        db.createObjectStore(STORES.responses, { keyPath: "key" });
        if (!db.objectStoreNames.contains(STORES.queue)) {
          db.createObjectStore(STORES.queue, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      // Navigation privée / stockage refusé : on fonctionne sans base.
      request.onerror = () => resolve(null);
    });
  }
  return dbPromise;
}

/**
 * Exécute une opération dans une transaction et renvoie le résultat de la
 * dernière requête (ou null si la base est indisponible).
 */
export function runStore(storeName, mode, action) {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(null);
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result = null;
        const request = action(store);
        if (request) request.onsuccess = () => (result = request.result);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      }),
  );
}

export async function allEntries(storeName) {
  return (await runStore(storeName, "readonly", (store) => store.getAll())) || [];
}

export function deleteKeys(storeName, keys) {
  if (!keys.length) return Promise.resolve(null);
  return runStore(storeName, "readwrite", (store) => {
    keys.forEach((k) => store.delete(k));
    return null;
  });
}
