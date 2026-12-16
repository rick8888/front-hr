import apiClient from "../../../services/api.js";
import { downloadFile } from "../../../utils/downloadFile.js";
import { unwrapList, unwrapResource } from "../utils/payroll-http.js";

/**
 * API phase 1 RDC : taux de change, lots de paiement, décomptes finaux,
 * personnes à charge.
 */
export const exchangeRateApi = {
  async list(params = {}) {
    const { data } = await apiClient.get("/exchange-rates", { params: { per_page: 100, ...params } });
    return unwrapList(data);
  },
  async create(payload) {
    const { data } = await apiClient.post("/exchange-rates", payload);
    return unwrapResource(data);
  },
  async remove(id) {
    await apiClient.delete(`/exchange-rates/${id}`);
  },
  /** Récupère tout de suite les cours officiels BCC (super-admin). */
  async fetchBcc() {
    const { data } = await apiClient.post("/exchange-rates/fetch-bcc");
    return data?.data ?? data;
  },
};

export const paymentBatchApi = {
  async list(params = {}) {
    const { data } = await apiClient.get("/payment-batches", { params });
    return unwrapList(data);
  },
  async show(id) {
    const { data } = await apiClient.get(`/payment-batches/${id}`);
    return unwrapResource(data);
  },
  /** @returns {Promise<{batches: object[], skipped: object[], warnings: object[]}>} */
  async prepare(payload) {
    const { data } = await apiClient.post("/payment-batches/prepare", payload);
    return {
      batches: unwrapList(data),
      skipped: Array.isArray(data?.skipped) ? data.skipped : [],
      warnings: Array.isArray(data?.warnings) ? data.warnings : [],
    };
  },
  /** Fichier du lot, au format choisi (sinon format par défaut de la société). */
  async download(batch, format = null) {
    await downloadFile(`/payment-batches/${batch.id}/export`, `paiement-${batch.period}-${batch.method}.csv`, format ? { params: { format } } : {});
  },
  /** Formats de fichiers de paiement (3.3). */
  async fileSettings() {
    const { data } = await apiClient.get("/payment-file-settings");
    return data?.data ?? data;
  },
  async saveFileSettings(payload) {
    const { data } = await apiClient.put("/payment-file-settings", payload);
    return data?.data ?? data;
  },
  async markPaid(id) {
    const { data } = await apiClient.post(`/payment-batches/${id}/mark-paid`);
    return unwrapResource(data);
  },
  async cancel(id) {
    const { data } = await apiClient.post(`/payment-batches/${id}/cancel`);
    return unwrapResource(data);
  },
};

export const finalSettlementApi = {
  async list(employeeId) {
    const { data } = await apiClient.get(`/employees/${employeeId}/final-settlements`);
    return unwrapList(data);
  },
  async preview(employeeId, payload) {
    const { data } = await apiClient.post(`/employees/${employeeId}/final-settlements/preview`, payload);
    return unwrapResource(data);
  },
  async create(employeeId, payload) {
    const { data } = await apiClient.post(`/employees/${employeeId}/final-settlements`, payload);
    return unwrapResource(data);
  },
  async validate(id) {
    const { data } = await apiClient.post(`/final-settlements/${id}/validate`);
    return unwrapResource(data);
  },
  async cancel(id) {
    const { data } = await apiClient.post(`/final-settlements/${id}/cancel`);
    return unwrapResource(data);
  },
  async downloadPdf(settlement) {
    await downloadFile(`/final-settlements/${settlement.id}/pdf`, `solde-de-tout-compte-${settlement.id}.pdf`);
  },
};

export const dependentApi = {
  async list(employeeId) {
    const { data } = await apiClient.get(`/employees/${employeeId}/dependents`);
    return unwrapList(data);
  },
  async create(employeeId, payload) {
    const { data } = await apiClient.post(`/employees/${employeeId}/dependents`, payload);
    return unwrapResource(data);
  },
  async update(employeeId, id, payload) {
    const { data } = await apiClient.patch(`/employees/${employeeId}/dependents/${id}`, payload);
    return unwrapResource(data);
  },
  async remove(employeeId, id) {
    await apiClient.delete(`/employees/${employeeId}/dependents/${id}`);
  },
};

export const periodClosureApi = {
  async list() {
    const { data } = await apiClient.get("/payroll/period-closures");
    return unwrapList(data);
  },
  async status(period) {
    const { data } = await apiClient.get("/payroll/period-closures/status", { params: { period } });
    return unwrapResource(data);
  },
  async close(period) {
    const { data } = await apiClient.post("/payroll/period-closures", { period });
    return unwrapResource(data);
  },
  async reopen(id, reason) {
    const { data } = await apiClient.post(`/payroll/period-closures/${id}/reopen`, { reason });
    return unwrapResource(data);
  },
};

export const retroAdjustmentApi = {
  async list(params = {}) {
    const { data } = await apiClient.get("/payroll/retro-adjustments", { params });
    return unwrapList(data);
  },
  async preview(payload) {
    const { data } = await apiClient.post("/payroll/retro-adjustments/preview", payload);
    return unwrapResource(data);
  },
  async apply(payload) {
    const { data } = await apiClient.post("/payroll/retro-adjustments", payload);
    return unwrapResource(data);
  },
  /** Écarts de tous les salariés (société ou département) pour un rappel collectif. */
  async bulkPreview(payload) {
    const { data } = await apiClient.post("/payroll/retro-adjustments/bulk-preview", payload);
    return data?.data ?? data;
  },
  async bulkApply(payload) {
    const { data } = await apiClient.post("/payroll/retro-adjustments/bulk", payload);
    return data?.data ?? data;
  },
  async cancel(id) {
    const { data } = await apiClient.post(`/payroll/retro-adjustments/${id}/cancel`);
    return unwrapResource(data);
  },
};

export const simulatorApi = {
  async components() {
    const { data } = await apiClient.get("/payroll/simulator/components");
    return unwrapList(data);
  },
  async simulate(payload) {
    const { data } = await apiClient.post("/payroll/simulator", payload);
    return unwrapResource(data);
  },
  async downloadPdf(payload) {
    await downloadFile("/payroll/simulator/pdf", `simulation-salaire-${payload.period}.pdf`, { method: "post", data: payload });
  },
};

export const annualSummaryApi = {
  async book(year) {
    const { data } = await apiClient.get("/payroll/annual-summary", { params: { year } });
    return unwrapResource(data);
  },
  async downloadCsv(year) {
    await downloadFile(`/payroll/annual-summary/csv?year=${encodeURIComponent(year)}`, `livre-de-paie-${year}.csv`);
  },
  async downloadCertificate(employeeId, year, matricule) {
    await downloadFile(
      `/payroll/annual-summary/employees/${employeeId}/certificate?year=${encodeURIComponent(year)}`,
      `attestation-remunerations-${matricule || employeeId}-${year}.pdf`,
    );
  },
};

export const accountingSettingsApi = {
  async show() {
    const { data } = await apiClient.get("/payroll/accounting-settings");
    return data?.data ?? data;
  },
  async update(payload) {
    const { data } = await apiClient.put("/payroll/accounting-settings", payload);
    return data?.data ?? data;
  },
};

export const accountingExportApi = {
  async preview(period) {
    const { data } = await apiClient.get("/payroll/accounting-export", { params: { period } });
    return unwrapResource(data);
  },
  async downloadCsv(period) {
    await downloadFile(`/payroll/accounting-export/csv?period=${encodeURIComponent(period)}`, `journal-paie-${period}.csv`);
  },
};

/** Formatage monétaire tolérant aux devises (USD, CDF, XOF…). */
export function formatAmount(value, currency, locale = "fr-FR") {
  const n = Number(value ?? 0);
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "USD", maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${n.toFixed(2)} ${currency ?? ""}`.trim();
  }
}
