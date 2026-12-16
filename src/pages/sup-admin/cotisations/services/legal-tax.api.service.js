import apiClient from "../../../../services/api.js";

/**
 * API HR — /api/v1/legal-taxes
 */
export const legalTaxApiService = {
  async fetchLegalTaxes(params = {}) {
    const { data } = await apiClient.get("/legal-taxes", {
      params: { per_page: 200, ...params },
    });
    return data.data ?? data;
  },

  async fetchLegalTax(id) {
    const { data } = await apiClient.get(`/legal-taxes/${id}`);
    return data.data ?? data;
  },

  async createLegalTax(payload) {
    const { data } = await apiClient.post("/legal-taxes", payload);
    return data.data ?? data;
  },

  async updateLegalTax(id, payload) {
    const { data } = await apiClient.put(`/legal-taxes/${id}`, payload);
    return data.data ?? data;
  },

  /** Versions datées (3.2) : historique, valeurs d'origine. */
  async fetchVersions(id) {
    const { data } = await apiClient.get(`/legal-taxes/${id}/versions`);
    return data.data ?? data;
  },

  /** @returns {Promise<{data: object, locked_payrolls: number}>} */
  async createVersion(id, payload) {
    const { data } = await apiClient.post(`/legal-taxes/${id}/versions`, payload);
    return data;
  },

  async deleteVersion(id, versionId) {
    const { data } = await apiClient.delete(`/legal-taxes/${id}/versions/${versionId}`);
    return data.data ?? data;
  },

  async deleteLegalTax(id) {
    await apiClient.delete(`/legal-taxes/${id}`);
    return true;
  },
};
