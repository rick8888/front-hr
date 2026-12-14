import axios from "axios";
import { clearToken, getToken, isCookieAuth } from "./authSession.js";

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
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.skipAuthRedirect
    ) {
      clearToken();
      localStorage.removeItem("user");
      const path = window.location.pathname;
      if (path !== "/" && !path.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
