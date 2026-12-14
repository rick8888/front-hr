import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../src/services/offline/offlineCache.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, readCached: vi.fn(), writeCached: vi.fn(() => Promise.resolve()), clearOfflineCache: vi.fn() };
});

const cache = await import("../../src/services/offline/offlineCache.js");
const { offlineState, markOnline } = await import("../../src/services/offline/offlineState.js");
const { apiClient } = await import("../../src/services/api.js");
const { parseApiError } = await import("../../src/utils/apiErrors.js");

function loginAs(role, id = 7) {
  localStorage.setItem("user", JSON.stringify({ id, role }));
}

describe("cacheKeyFor", () => {
  afterEach(() => localStorage.clear());

  it("ne met en cache que les lectures du libre-service d'un salarié", () => {
    loginAs("employe");
    expect(cache.cacheKeyFor({ method: "get", url: "/self-service/payslips" })).toBe("7|/self-service/payslips");
    expect(cache.cacheKeyFor({ method: "get", url: "/self-service/payslips/12/pdf" })).toBe("7|/self-service/payslips/12/pdf");
    expect(cache.cacheKeyFor({ method: "get", url: "/leave-balance", params: { year: 2026, empty: "" } })).toBe("7|/leave-balance?year=2026");
    expect(cache.cacheKeyFor({ method: "post", url: "/leave-requests" })).toBeNull();
    expect(cache.cacheKeyFor({ method: "get", url: "/payrolls" })).toBeNull();
  });

  it("ne garde rien pour les comptes RH / admin ou sans session", () => {
    loginAs("admin");
    expect(cache.cacheKeyFor({ method: "get", url: "/self-service/payslips" })).toBeNull();
    localStorage.clear();
    expect(cache.cacheKeyFor({ method: "get", url: "/self-service/payslips" })).toBeNull();
  });
});

describe("client API hors-ligne", () => {
  // Comme axios : erreur réseau sans réponse, rattachée à la requête.
  const networkError = (config) => Promise.reject(new AxiosError("Network Error", "ERR_NETWORK", config));

  beforeEach(() => {
    markOnline();
    loginAs("employe");
  });
  afterEach(() => localStorage.clear());

  it("enregistre les lectures réussies du libre-service", async () => {
    const { data } = await apiClient.get("/self-service/payslips", { adapter: (config) => Promise.resolve({ data: { items: [1] }, status: 200, statusText: "OK", headers: {}, config }) });
    expect(data).toEqual({ items: [1] });
    expect(cache.writeCached).toHaveBeenCalledWith("7|/self-service/payslips", { items: [1] }, expect.any(Object));
  });

  it("sert la dernière copie sans réseau et signale des données anciennes", async () => {
    cache.readCached.mockResolvedValue({ data: { items: [1, 2] }, headers: {}, cachedAt: "2026-12-10T08:00:00.000Z" });
    const response = await apiClient.get("/self-service/payslips", { adapter: networkError });

    expect(response.offline).toBe(true);
    expect(response.data).toEqual({ items: [1, 2] });
    expect(offlineState.online).toBe(false);
    expect(offlineState.staleSince).toBe("2026-12-10T08:00:00.000Z");
  });

  it("sans copie ou pour une écriture, l'erreur remonte avec un message clair", async () => {
    cache.readCached.mockResolvedValue(null);
    await expect(apiClient.get("/self-service/payslips", { adapter: networkError })).rejects.toThrow("Network Error");

    const error = await apiClient.post("/leave-requests", {}, { adapter: networkError }).catch((e) => e);
    expect(parseApiError(error)).toBe("Pas de connexion au serveur. Vérifiez votre réseau puis réessayez.");
  });
});
