import apiClient from "../../../../services/api.js";

/** API /country-rules/{pays}/{termination|accounting} (3.2). */
export const countryRulesApi = {
  async history(country, kind) {
    const { data } = await apiClient.get(`/country-rules/${country}/${kind}`);
    return data?.data ?? data;
  },
  async create(country, kind, payload) {
    const { data } = await apiClient.post(`/country-rules/${country}/${kind}`, payload);
    return data?.data ?? data;
  },
  async remove(country, kind, id) {
    const { data } = await apiClient.delete(`/country-rules/${country}/${kind}/${id}`);
    return data?.data ?? data;
  },
};
