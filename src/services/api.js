import axios from "axios";
import { clearToken, getToken, isCookieAuth } from "./authSession.js";
import { cacheKeyFor, clearOfflineCache, readCached, writeCached } from "./offline/offlineCache.js";
import { markOnline, markServedFromCache } from "./offline/offlineState.js";
import { getLocale } from "../i18n/index.js";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  // Mode cookie : envoie la session et l'en-tête X-XSRF-TOKEN (Sanctum SPA).
  withCredentials: isCookieAuth,
  withXSRFToken: isCookieAuth,
});

/** Mode cookie : initialise le cookie XSRF avant la connexion. */
export async function ensureCsrfCookie() {
  if (!isCookieAuth) return;
  const root = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  await axios.get(`${root}/sanctum/csrf-cookie`, { withCredentials: true });
}

// Add request interceptor
apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Langue de l'interface : l'API s'en sert pour les PDF et les libellés.
    config.headers["X-Locale"] = getLocale() === "en" ? "en" : "fr";
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor
apiClient.interceptors.response.use(
  async (response) => {
    markOnline();
    const key = cacheKeyFor(response.config);
    if (key) {
      const headers = {
        "content-type": response.headers?.["content-type"],
        "content-disposition": response.headers?.["content-disposition"],
      };
      // L'échec d'écriture du cache ne doit jamais bloquer l'écran.
      writeCached(key, response.data, headers).catch(() => {});
    }
    return response;
  },
  async (error) => {
    // Pas de réponse du serveur (réseau coupé) : on sert la dernière copie
    // enregistrée des lectures du libre-service, si elle existe.
    if (!error.response && error.config) {
      const key = cacheKeyFor(error.config);
      const cached = key ? await readCached(key) : null;
      if (cached) {
        markServedFromCache(cached.cachedAt);
        return {
          data: cached.data,
          status: 200,
          statusText: "OK (hors-ligne)",
          headers: cached.headers || {},
          config: error.config,
          offline: true,
          cachedAt: cached.cachedAt,
        };
      }
    }

    if (
      error.response?.status === 401 &&
      !error.config?.skipAuthRedirect
    ) {
      clearToken();
      localStorage.removeItem("user");
      clearOfflineCache();
      const path = window.location.pathname;
      if (path !== "/" && !path.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
