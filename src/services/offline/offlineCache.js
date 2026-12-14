/**
 * Cache hors-ligne des lectures du libre-service (IndexedDB, chiffré).
 *
 * Règles de sécurité :
 *  - seuls les comptes salarié et manager d'équipe sont concernés, et
 *    seulement une liste fermée de lectures (GET) ;
 *  - chaque entrée est rattachée à l'utilisateur et chiffrée avec la clé
 *    issue de son code PIN : sans PIN saisi, rien n'est lu ni écrit ;
 *  - tout est effacé à la déconnexion ou à l'expiration de la session (401) ;
 *  - les PDF de bulletins sont limités aux MAX_CACHED_PDFS plus récents.
 */
import { STORES, allEntries, deleteKeys, runStore } from "./offlineDb.js";
import { isUnlockedFor, openBytes, openJson, sealBytes, sealJson } from "./offlineCrypto.js";

/**
 * Nombre maximal de PDF de bulletins gardés sur l'appareil : les 3 derniers
 * mois, ce que demandent en général banques et bailleurs.
 */
export const MAX_CACHED_PDFS = 3;

/** Rôles dont les lectures personnelles sont gardées hors-ligne. */
export const OFFLINE_ROLES = ["employe", "employee", "team_manager"];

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

export function currentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function isOfflineEligible(user) {
  return Boolean(user?.id) && OFFLINE_ROLES.includes(String(user?.role || "").toLowerCase());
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
  if (!isOfflineEligible(user)) return null;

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

const userOf = (key) => String(key).split("|")[0];

async function blobBytes(blob) {
  if (typeof blob.arrayBuffer === "function") return new Uint8Array(await blob.arrayBuffer());
  return new Uint8Array(await new Response(blob).arrayBuffer());
}

/** @returns {Promise<{ key: string, data: unknown, headers: object, cachedAt: string } | null>} */
export async function readCached(key) {
  if (!isUnlockedFor(userOf(key))) return null;
  const entry = await runStore(STORES.responses, "readonly", (store) => store.get(key));
  if (!entry) return null;

  const meta = await openJson(entry.meta);
  if (!meta) return null;

  let data;
  if (meta.kind === "blob") {
    const bytes = await openBytes(entry.body);
    if (!bytes) return null;
    data = new Blob([bytes], { type: meta.type || "application/octet-stream" });
  } else {
    data = await openJson(entry.body);
  }

  return { key, data, headers: meta.headers || {}, cachedAt: entry.cachedAt };
}

export async function writeCached(key, data, headers = {}) {
  if (!isUnlockedFor(userOf(key))) return;

  const isBlob = typeof Blob !== "undefined" && data instanceof Blob;
  const meta = await sealJson({ headers, kind: isBlob ? "blob" : "json", type: isBlob ? data.type : null });
  const body = isBlob ? await sealBytes(await blobBytes(data)) : await sealJson(data);
  if (!meta || !body) return;

  await runStore(STORES.responses, "readwrite", (store) =>
    store.put({ key, meta, body, cachedAt: new Date().toISOString(), pdf: PDF_PATTERN.test(key) }),
  );
  if (PDF_PATTERN.test(key)) await prunePdfs(userOf(key));
}

/** Garde seulement les derniers PDF enregistrés pour l'utilisateur. */
async function prunePdfs(userId) {
  const pdfs = (await allEntries(STORES.responses))
    .filter((e) => e.pdf && userOf(e.key) === String(userId))
    .sort((a, b) => String(b.cachedAt).localeCompare(String(a.cachedAt)));
  await deleteKeys(STORES.responses, pdfs.slice(MAX_CACHED_PDFS).map((e) => e.key));
}

/** Efface les lectures en cache (déconnexion, session expirée, PIN épuisé). */
export function clearOfflineCache() {
  return runStore(STORES.responses, "readwrite", (store) => store.clear());
}
