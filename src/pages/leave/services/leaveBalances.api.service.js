import apiClient from "../../../services/api.js";

function unwrap(data) {
  return data?.data ?? data;
}

export const leaveBalancesApiService = {
  async fetchAll(year, params = {}) {
    const { data } = await apiClient.get("/leave-balances", {
      params: { year, ...params },
    });
    return unwrap(data);
  },

  async fetchEmployee(employeeCode, year) {
    const { data } = await apiClient.get(
      `/leave-balances/${encodeURIComponent(employeeCode)}`,
      { params: { year } },
    );
    return unwrap(data);
  },

  /** Congés légaux du pays (3.2) : aperçu du droit annuel de chaque salarié. */
  async legalPreview(year) {
    const { data } = await apiClient.get("/legal-leave/entitlements", { params: { year } });
    return unwrap(data);
  },

  /** Crée les types légaux manquants et relève les soldes inférieurs au minimum légal. */
  async legalApply(year) {
    const { data } = await apiClient.post("/legal-leave/entitlements", { year });
    return unwrap(data);
  },

  /** Mode d'acquisition des congés légaux : "monthly" (automatique chaque mois) ou "annual". */
  async legalMode(mode, year) {
    const { data } = await apiClient.put("/legal-leave/mode", { mode, year });
    return unwrap(data);
  },

  async setInitial(employeeCode, payload) {
    const { data } = await apiClient.put(
      `/leave-balances/${encodeURIComponent(employeeCode)}/initial`,
      payload,
    );
    return unwrap(data);
  },
};
