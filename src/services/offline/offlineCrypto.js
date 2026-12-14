import { reactive } from "vue";

/**
 * Code PIN du téléphone (2.6, étape D).
 *
 * Le PIN (4 à 6 chiffres) ne quitte jamais l'appareil : il sert à dériver
 * (PBKDF2-SHA-256) une clé AES-GCM qui chiffre les données hors-ligne.
 * La clé n'existe qu'en mémoire, tant que l'application est déverrouillée.
 * Après PIN_MAX_ATTEMPTS erreurs, les données hors-ligne sont effacées.
 *
 * Limite assumée : un PIN court ne résiste pas à une attaque outillée sur un
 * téléphone volé ; il protège contre l'accès « à la main » (prêt, perte).
 */

export const PIN_MIN_LENGTH = 4;
export const PIN_MAX_LENGTH = 6;
export const PIN_MAX_ATTEMPTS = 5;

const META_PREFIX = "bravo-rh-pin:";
const VERIFIER_TEXT = "bravo-rh-offline-v1";
let iterations = 310000;

/** État partagé du verrou : none (pas de PIN) | locked | unlocked. */
export const pinState = reactive({
  userId: null,
  status: "none",
});

let sessionKey = null;

function subtle() {
  const c = globalThis.crypto;
  return c && c.subtle ? c.subtle : null;
}

export function isCryptoAvailable() {
  return subtle() !== null && typeof globalThis.crypto.getRandomValues === "function";
}

function metaKey(userId) {
  return `${META_PREFIX}${userId}`;
}

function readMeta(userId) {
  try {
    return JSON.parse(localStorage.getItem(metaKey(userId)) || "null");
  } catch {
    return null;
  }
}

function writeMeta(userId, meta) {
  localStorage.setItem(metaKey(userId), JSON.stringify(meta));
}

const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromB64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

async function deriveKey(pin, salt, rounds) {
  const material = await subtle().importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
  return subtle().deriveKey(
    { name: "PBKDF2", salt, iterations: rounds, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptWith(key, bytes) {
  const iv = randomBytes(12);
  const ct = await subtle().encrypt({ name: "AES-GCM", iv }, key, bytes);
  return { iv: toB64(iv), ct: new Uint8Array(ct) };
}

async function decryptWith(key, payload) {
  const plain = await subtle().decrypt({ name: "AES-GCM", iv: fromB64(payload.iv) }, key, payload.ct);
  return new Uint8Array(plain);
}

export function isValidPinFormat(pin) {
  return new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(String(pin || ""));
}

export function hasPin(userId) {
  return Boolean(userId) && readMeta(userId) !== null;
}

/** Nombre d'essais restants avant effacement. */
export function remainingAttempts(userId) {
  const meta = readMeta(userId);
  return meta ? Math.max(0, PIN_MAX_ATTEMPTS - Number(meta.failed || 0)) : PIN_MAX_ATTEMPTS;
}

/** Remet le verrou dans l'état de l'utilisateur connecté (au démarrage). */
export function syncPinState(userId) {
  if (pinState.userId !== userId) {
    sessionKey = null;
  }
  pinState.userId = userId || null;
  if (!userId) pinState.status = "none";
  else if (sessionKey) pinState.status = "unlocked";
  else pinState.status = hasPin(userId) ? "locked" : "none";
}

export async function createPin(userId, pin) {
  if (!isValidPinFormat(pin)) throw new Error("invalid_pin_format");
  const salt = randomBytes(16);
  const key = await deriveKey(String(pin), salt, iterations);
  const verifier = await encryptWith(key, new TextEncoder().encode(VERIFIER_TEXT));
  writeMeta(userId, {
    v: 1,
    salt: toB64(salt),
    iterations,
    verifier: { iv: verifier.iv, ct: toB64(verifier.ct) },
    failed: 0,
  });
  sessionKey = key;
  pinState.userId = userId;
  pinState.status = "unlocked";
}

/**
 * @returns {Promise<{ ok: boolean, remaining: number, exhausted: boolean }>}
 */
export async function unlockWithPin(userId, pin) {
  const meta = readMeta(userId);
  if (!meta) return { ok: false, remaining: 0, exhausted: true };

  let key = null;
  try {
    key = await deriveKey(String(pin), fromB64(meta.salt), Number(meta.iterations) || iterations);
    const plain = await decryptWith(key, { iv: meta.verifier.iv, ct: fromB64(meta.verifier.ct) });
    if (new TextDecoder().decode(plain) !== VERIFIER_TEXT) throw new Error("mismatch");
  } catch {
    const failed = Number(meta.failed || 0) + 1;
    writeMeta(userId, { ...meta, failed });
    const remaining = Math.max(0, PIN_MAX_ATTEMPTS - failed);
    return { ok: false, remaining, exhausted: remaining === 0 };
  }

  writeMeta(userId, { ...meta, failed: 0 });
  sessionKey = key;
  pinState.userId = userId;
  pinState.status = "unlocked";
  return { ok: true, remaining: PIN_MAX_ATTEMPTS, exhausted: false };
}

/** Verrouille : la clé est oubliée, les données restent chiffrées. */
export function lockPin() {
  sessionKey = null;
  if (pinState.userId && hasPin(pinState.userId)) pinState.status = "locked";
}

/** Supprime le PIN de l'appareil (après trop d'erreurs ou « code oublié »). */
export function forgetPin(userId) {
  if (userId) localStorage.removeItem(metaKey(userId));
  sessionKey = null;
  pinState.status = "none";
}

/** La clé est disponible pour cet utilisateur. */
export function isUnlockedFor(userId) {
  return Boolean(sessionKey) && pinState.status === "unlocked" && String(pinState.userId) === String(userId);
}

/** Chiffre des octets avec la clé de session (null si verrouillé). */
export async function sealBytes(bytes) {
  if (!sessionKey) return null;
  return encryptWith(sessionKey, bytes);
}

export async function openBytes(payload) {
  if (!sessionKey || !payload) return null;
  try {
    return await decryptWith(sessionKey, payload);
  } catch {
    return null;
  }
}

export async function sealJson(value) {
  return sealBytes(new TextEncoder().encode(JSON.stringify(value ?? null)));
}

export async function openJson(payload) {
  const bytes = await openBytes(payload);
  if (!bytes) return null;
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** Réservé aux tests : accélère la dérivation de clé. */
export function __setPinIterationsForTests(value) {
  iterations = value;
}
