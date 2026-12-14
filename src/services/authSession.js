/**
 * Mode d'authentification du front.
 *
 * - "token"  (défaut) : jeton Bearer Sanctum stocké dans localStorage.
 * - "cookie"          : session Sanctum (cookie HttpOnly + CSRF) — aucun jeton
 *   lisible par JavaScript, donc non volable par une faille XSS. Nécessite
 *   SANCTUM_SPA_COOKIE=true côté API et front/API sur le même domaine.
 *
 * Activer : VITE_AUTH_MODE=cookie
 */
export const AUTH_MODE =
  (import.meta.env.VITE_AUTH_MODE || "token").toLowerCase() === "cookie" ? "cookie" : "token";

export const isCookieAuth = AUTH_MODE === "cookie";

export function getToken() {
  return isCookieAuth ? null : localStorage.getItem("token");
}

export function setToken(token) {
  if (!isCookieAuth && token) {
    localStorage.setItem("token", token);
  }
}

export function clearToken() {
  localStorage.removeItem("token");
}

/** Indique qu'une session a probablement été ouverte (à confirmer par /auth/me). */
export function hasSessionHint() {
  return isCookieAuth ? localStorage.getItem("user") !== null : Boolean(getToken());
}
