import apiClient from "../../../services/api.js";

const unwrap = (data) => data?.data ?? data;

/** Clés d'API et webhooks de la société (3.3). */
export const integrationsApi = {
  async overview() {
    return unwrap((await apiClient.get("/integrations")).data);
  },
  /** @returns {Promise<{key: object, token: string}>} jeton en clair affiché une seule fois */
  async createKey(payload) {
    return unwrap((await apiClient.post("/integrations/api-keys", payload)).data);
  },
  async revokeKey(id) {
    return unwrap((await apiClient.post(`/integrations/api-keys/${id}/revoke`)).data);
  },
  /** @returns {Promise<{webhook: object, secret: string}>} secret affiché une seule fois */
  async createWebhook(payload) {
    return unwrap((await apiClient.post("/integrations/webhooks", payload)).data);
  },
  async updateWebhook(id, payload) {
    return unwrap((await apiClient.patch(`/integrations/webhooks/${id}`, payload)).data);
  },
  async deleteWebhook(id) {
    return unwrap((await apiClient.delete(`/integrations/webhooks/${id}`)).data);
  },
  async ping(id) {
    return unwrap((await apiClient.post(`/integrations/webhooks/${id}/ping`)).data);
  },
  async deliveries(id) {
    return unwrap((await apiClient.get(`/integrations/webhooks/${id}/deliveries`)).data);
  },
};
