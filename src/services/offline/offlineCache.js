/**
 * Cache hors-ligne des lectures du libre-service salarié (IndexedDB).
 *
 * Règles de sécurité :
 *  - seuls les comptes « employee » sont concernés, et seulement une liste
 *    fermée de lectures (GET) de leurs propres données ;
 *  - chaque entrée est rattachée à l'utilisateur ; tout est effacé à la
 *    déconnexion ou à l'expiration de la session (401) ;
 *  - les PDF de bulletins sont limités aux plus récemment consultés.
 */

const DB_NAME = "bravo-rh-offline";
const STORE = "responses";
const DB_VERSION = 1;

/** Nombre maximal de PDF de bulletins gardés sur l'appareil. */
export const MAX_CACHED_PDFS = 3;

/** Lectures autorisées (chemin relatif à l'URL de l'API, sans paramètres). */
const CACHEABLE = [
  /^\/self-service\/profile$/,
  /^\/self-service\/payslips$/,
  /^\/self-service\/payslips\/\d+$/,
  /^\/self-service\/payslips\/\d+\/pdf$/,
  /^\/leave-balance$/,
  /^\/leave-requests$/,
  /^\/leave-types$/,
  /^\/attendance$/,
  /^\/holidays$/,
];

const PDF_PATTERN = /\/pdf$/;

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function normalizePath(url = "") {
  const path = String(url).split("?")[0];
  const withoutBase = path.replace(/^https?:\/\/[^/]+/, "").replace(/^\/api\/v\d+/, "");
  return withoutBase.startsWith("/") ? withoutBase : `/${withoutBase}`;
}

/**
 * Clé de cache de la requête, ou null si elle ne doit pas être mise en cache.
 * @param {{ method?: string, url?: string, params?: Record<string, unknown> }} config
 */
export function cacheKeyFor(config) {
  if (!config || String(config.method || "get").toLowerCase() !== "get") return null;
  const user = currentUser();
  // Rôle salarié tel que stocké par authStore (« employe », ou « employee » brut).
  const role = String(user?.role || "").toLowerCase();
  if (!user?.id || (role !== "employe" && role !== "employee")) return null;

  const path = normalizePath(config.url);
  if (!CACHEABLE.some((re) => re.test(path))) return null;

  const params = config.params && typeof config.params === "object" ? config.params : {};
  const query = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort()
    .map((k) => `${k}=${encodeURIComponent(String(params[k]))}`)
    .join("&");

  return `${user.id}|${path}${query ? `?${query}` : ""}`;
}

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      // Navigation privée / stockage refusé : on fonctionne sans cache.
      request.onerror = () => resolve(null);
    });
  }
  return dbPromise;
}

function run(mode, action) {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(null);
        const tx = db.transaction(STORE, mode);
        const store = tx.objectStore(STORE);
        let result = null;
        const request = action(store);
        if (request) request.onsuccess = () => (result = request.result);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      }),
  );
}

/** @returns {Promise<{ key: string, data: unknown, headers: object, cachedAt: string } | null>} */
export function readCached(key) {
  return run("readonly", (store) => store.get(key));
}

export async function writeCached(key, data, headers = {}) {
  await run("readwrite", (store) =>
    store.put({ key, data, headers, cachedAt: new Date().toISOString(), pdf: PDF_PATTERN.test(key) }),
  );
  if (PDF_PATTERN.test(key)) await prunePdfs(key.split("|")[0]);
}

async function allEntries() {
  return (await run("readonly", (store) => store.getAll())) || [];
}

/** Garde seulement les derniers PDF consultés par l'utilisateur. */
async function prunePdfs(userId) {
  const pdfs = (await allEntries())
    .filter((e) => e.pdf && e.key.startsWith(`${userId}|`))
    .sort((a, b) => String(b.cachedAt).localeCompare(String(a.cachedAt)));
  const extra = pdfs.slice(MAX_CACHED_PDFS);
  if (!extra.length) return;
  await run("readwrite", (store) => {
    extra.forEach((e) => store.delete(e.key));
    return null;
  });
}

/** Efface toutes les données hors-ligne (déconnexion, session expirée). */
export function clearOfflineCache() {
  return run("readwrite", (store) => store.clear());
}
