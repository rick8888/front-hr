import apiClient from "../../../services/api.js";

function messageFromBlob(blob, fallback) {
  return blob.text().then((text) => {
    try {
      return JSON.parse(text).message || fallback;
    } catch {
      return fallback;
    }
  });
}

export const complianceDeclarationReportApiService = {
  async fetchReport(period) {
    const { data } = await apiClient.get("/compliance-declarations/report", {
      params: { period },
    });
    return data?.data ?? data;
  },

  async fetchEvolution({ months = 12, endPeriod } = {}) {
    const { data } = await apiClient.get("/compliance-declarations/evolution", {
      params: {
        months,
        ...(endPeriod ? { end_period: endPeriod } : {}),
      },
    });
    return data?.data ?? data;
  },

  async updatePayment({ period, obligationId, isPaid }) {
    const { data } = await apiClient.post("/compliance-declarations/payment", {
      period,
      obligation_id: obligationId,
      is_paid: isPaid,
    });
    return data?.data ?? data;
  },

  async updateFiling({ period, obligationId, status, externalReference, rejectionReason, file }) {
    const form = new FormData();
    form.append("period", period);
    form.append("obligation_id", obligationId);
    form.append("status", status);
    if (externalReference) form.append("external_reference", externalReference);
    if (rejectionReason) form.append("rejection_reason", rejectionReason);
    if (file) form.append("file", file);

    const { data } = await apiClient.post("/compliance-declarations/filing", form);
    return data?.data ?? data;
  },

  async storePayment({ period, obligationId, amount, currency, paidAt, reference, notes, proof }) {
    const form = new FormData();
    form.append("period", period);
    form.append("obligation_id", obligationId);
    form.append("amount", amount);
    form.append("currency", currency);
    form.append("paid_at", paidAt);
    if (reference) form.append("reference", reference);
    if (notes) form.append("notes", notes);
    if (proof) form.append("proof", proof);

    const { data } = await apiClient.post("/compliance-declarations/payments", form);
    return data?.data ?? data;
  },

  async downloadEvidence(url, filename) {
    const response = await apiClient.get(url, { responseType: "blob" });
    const { data } = response;
    const disposition = response.headers?.["content-disposition"] ?? "";
    const serverFilename = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
    const objectUrl = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = serverFilename ?? filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  },

  async downloadPdf(period) {
    try {
      const response = await apiClient.get("/compliance-declarations/report/pdf", {
        params: { period },
        responseType: "blob",
      });
      const blob = response.data;
      if (blob?.type?.includes("application/json")) {
        throw new Error(await messageFromBlob(blob, "Le téléchargement du PDF a échoué."));
      }

      const disposition = response.headers?.["content-disposition"] ?? "";
      const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1]
        ?? `rapport-declarations-${period}.pdf`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      if (error.response?.data instanceof Blob) {
        throw new Error(await messageFromBlob(error.response.data, "Le téléchargement du PDF a échoué."));
      }
      throw error instanceof Error ? error : new Error("Le téléchargement du PDF a échoué.");
    }
  },

  async fetchReceiptPdf(period, obligationId) {
    try {
      const response = await apiClient.get("/compliance-declarations/receipt", {
        params: { period, obligation_id: obligationId },
        responseType: "blob",
      });
      const blob = response.data;
      if (blob?.type?.includes("application/json")) {
        throw new Error(await messageFromBlob(blob, "La génération du reçu a échoué."));
      }
      return blob;
    } catch (error) {
      if (error.response?.data instanceof Blob) {
        throw new Error(await messageFromBlob(error.response.data, "La génération du reçu a échoué."));
      }
      throw error instanceof Error ? error : new Error("La génération du reçu a échoué.");
    }
  },

  async uploadPreetabli({ period, obligationId, file }) {
    const form = new FormData();
    form.append("period", period);
    form.append("obligation_id", obligationId);
    form.append("file", file);
    const { data } = await apiClient.post("/compliance-declarations/preetabli", form);
    return data?.data ?? data;
  },

  async downloadOfficialExport({ period, obligationId, format = "csv" }) {
    try {
      const response = await apiClient.get("/compliance-declarations/official-export", {
        params: {
          period,
          obligation_id: obligationId,
          format,
        },
        responseType: "blob",
      });
      const blob = response.data;
      if (blob?.type?.includes("application/json")) {
        throw new Error(await messageFromBlob(blob, "L'export officiel a échoué."));
      }

      const disposition = response.headers?.["content-disposition"] ?? "";
      const ext =
        format === "ma_bds"
          ? "txt"
          : format === "ma_dgi_ir" || format === "xml"
            ? "xml"
            : "csv";
      const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1]
        ?? `export-declaration-${period}.${ext}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      return {
        format: response.headers?.["x-export-format"] ?? format,
        notice: response.headers?.["x-export-notice"] ?? "",
        warningsCount: Number(response.headers?.["x-export-warnings-count"] ?? 0),
        complete: response.headers?.["x-export-complete"] === "1",
      };
    } catch (error) {
      if (error.response?.data instanceof Blob) {
        throw new Error(await messageFromBlob(error.response.data, "L'export officiel a échoué."));
      }
      throw error instanceof Error ? error : new Error("L'export officiel a échoué.");
    }
  },
};
