import apiClient from "../../../services/api.js";

export const hrAnalyticsApi = {
  /** @param {{from: string, to: string, currency?: string}} params */
  async show(params) {
    const { data } = await apiClient.get("/hr-analytics", { params });
    return data?.data ?? data;
  },
};
