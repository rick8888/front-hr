import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { authApiService } from "../services/auth.api.service.js";
import { ensureCsrfCookie } from "../services/api.js";
import { clearToken, hasSessionHint, setToken } from "../services/authSession.js";
import { clearOfflineCache } from "../services/offline/offlineCache.js";
import { lockPin } from "../services/offline/offlineCrypto.js";
import { clearQueue } from "../services/offline/offlineQueue.js";

function normalizeRole(role) {
  if (role === "employee") return "employe";
  return role ?? null;
}

function mapApiUser(apiUser) {
  if (!apiUser) return null;

  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    role: normalizeRole(apiUser.role),
    permissions: Array.isArray(apiUser.permissions) ? apiUser.permissions : [],
    company_id: apiUser.company_id,
    company: apiUser.company_name ?? apiUser.company ?? null,
  };
}

export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const isAuthenticated = ref(false);

  const isSuperAdmin = computed(() => user.value?.role === "super_admin");
  const isAdmin = computed(() =>
    ["admin", "team_manager"].includes(user.value?.role)
  );
  const isEmployee = computed(() => user.value?.role === "employe");
  const isTenant = computed(() => user.value?.role === "tenant");
  const permissions = computed(() => user.value?.permissions ?? []);
  const homePath = computed(() => {
    if (isTenant.value) return "/tenant/dashboard";
    if (isSuperAdmin.value) return "/sup-admin/entreprises";
    if (isEmployee.value) return "/dashboard-2";
    return "/dashboard";
  });

  function can(...keys) {
    if (isSuperAdmin.value) return true;
    const list = permissions.value;
    if (!list.length) return false;
    return keys.some((key) => list.includes(key));
  }

  function persistUser() {
    if (user.value) {
      localStorage.setItem("user", JSON.stringify(user.value));
    }
  }

  function hydrateAuth() {
    const savedUser = localStorage.getItem("user");

    if (savedUser && hasSessionHint()) {
      try {
        const parsed = JSON.parse(savedUser);
        user.value = {
          ...parsed,
          role: normalizeRole(parsed.role),
          permissions: Array.isArray(parsed.permissions) ? parsed.permissions : [],
        };
        isAuthenticated.value = true;
      } catch {
        logout();
      }
    }
  }

  async function validateAuth() {
    if (!hasSessionHint()) return;

    try {
      const apiUser = await authApiService.me();
      user.value = mapApiUser(apiUser);
      isAuthenticated.value = true;
      persistUser();
    } catch (error) {
      // Sans réseau (aucune réponse du serveur), on garde la session locale :
      // le libre-service reste consultable hors-ligne. Seul un refus explicite
      // du serveur (401, 403…) déconnecte.
      if (!error?.response) return;
      logout();
    }
  }

  async function login(credentials) {
    await ensureCsrfCookie();
    const data = await authApiService.login(credentials);
    setToken(data.token);
    user.value = mapApiUser(data.user);
    isAuthenticated.value = true;
    persistUser();
  }

  async function logout() {
    try {
      await authApiService.logout();
    } catch {
      // Token déjà invalide ou session expirée
    }

    user.value = null;
    isAuthenticated.value = false;
    clearToken();
    localStorage.removeItem("rememberMe");
    localStorage.removeItem("user");
    // Déconnexion volontaire : rien ne reste sur le téléphone (le PIN, qui ne
    // protège plus aucune donnée, est conservé pour la prochaine connexion).
    await clearOfflineCache();
    await clearQueue();
    lockPin();
  }

  async function initAuth() {
    hydrateAuth();
    await validateAuth();
  }

  return {
    user,
    isAuthenticated,
    isAdmin,
    isEmployee,
    isTenant,
    isSuperAdmin,
    permissions,
    homePath,
    can,
    hydrateAuth,
    validateAuth,
    login,
    logout,
    initAuth,
  };
});
