import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { tenantProfileApiService } from "../services/tenant-profile.api.service.js";
import { complianceObligationApiService } from "../../sup-admin/declarations/services/compliance-obligation.api.service.js";
import {
  applyPaymentStatusToDeadlines,
  computeAllDeadlines,
} from "../../../data/compliance-obligation/deadlines.js";
import { parseApiError } from "../../../utils/apiErrors.js";
import { useAuthStore } from "../../../stores/authStore.js";
import { complianceDeclarationReportApiService } from "../services/compliance-declaration-report.api.service.js";

export const useMyDeadlinesStore = defineStore("myDeadlines", () => {
  const company = ref(null);
  const obligations = ref([]);
  const loading = ref(true);
  const error = ref(null);
  const typeFilter = ref("all");
  const reportPeriod = ref(currentPeriod());
  const report = ref(null);
  const reportLoading = ref(false);
  const reportError = ref(null);
  const pdfLoading = ref(false);
  const receiptLoading = ref({});
  const paymentUpdating = ref({});
  const filingUpdating = ref({});
  const paymentSaving = ref({});
  const exportLoading = ref({});
  const preetabliUploading = ref({});

  const deadlines = computed(() =>
    applyPaymentStatusToDeadlines(
      computeAllDeadlines(obligations.value),
      report.value?.obligations,
    ),
  );

  const filteredDeadlines = computed(() => {
    if (typeFilter.value === "all") return deadlines.value;
    return deadlines.value.filter((d) => d.type === typeFilter.value);
  });

  const overdueCount = computed(
    () => deadlines.value.filter((d) => d.status === "overdue").length
  );

  const dueSoonCount = computed(
    () => deadlines.value.filter((d) => d.status === "due_soon" || d.status === "grace").length
  );

  const thisMonthCount = computed(() => {
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return deadlines.value.filter((d) => d.due_date.startsWith(ym)).length;
  });

  async function loadReport() {
    if (!company.value) return;
    reportLoading.value = true;
    reportError.value = null;
    try {
      report.value = await complianceDeclarationReportApiService.fetchReport(reportPeriod.value);
    } catch (e) {
      reportError.value = parseApiError(e);
      report.value = null;
    } finally {
      reportLoading.value = false;
    }
  }

  async function downloadReportPdf() {
    if (!company.value || pdfLoading.value) return;
    pdfLoading.value = true;
    reportError.value = null;
    try {
      await complianceDeclarationReportApiService.downloadPdf(reportPeriod.value);
    } catch (e) {
      reportError.value = parseApiError(e);
    } finally {
      pdfLoading.value = false;
    }
  }

  async function updateDeclarationPayment(row) {
    if (!company.value || paymentUpdating.value[row.id]) return;
    paymentUpdating.value = { ...paymentUpdating.value, [row.id]: true };
    reportError.value = null;
    try {
      await complianceDeclarationReportApiService.updatePayment({
        period: reportPeriod.value,
        obligationId: row.id,
        isPaid: !row.payment?.is_paid,
      });
      await loadReport();
    } catch (e) {
      reportError.value = parseApiError(e);
    } finally {
      const updating = { ...paymentUpdating.value };
      delete updating[row.id];
      paymentUpdating.value = updating;
    }
  }

  async function updateDeclarationFiling(row, form) {
    if (!company.value || filingUpdating.value[row.id]) return;
    filingUpdating.value = { ...filingUpdating.value, [row.id]: true };
    reportError.value = null;
    try {
      await complianceDeclarationReportApiService.updateFiling({
        period: reportPeriod.value,
        obligationId: row.id,
        ...form,
      });
      await loadReport();
    } catch (e) {
      reportError.value = parseApiError(e);
    } finally {
      const updating = { ...filingUpdating.value };
      delete updating[row.id];
      filingUpdating.value = updating;
    }
  }

  async function recordDeclarationPayment(row, form) {
    if (!company.value || paymentSaving.value[row.id]) return;
    paymentSaving.value = { ...paymentSaving.value, [row.id]: true };
    reportError.value = null;
    try {
      await complianceDeclarationReportApiService.storePayment({
        period: reportPeriod.value,
        obligationId: row.id,
        ...form,
      });
      await loadReport();
    } catch (e) {
      reportError.value = parseApiError(e);
    } finally {
      const saving = { ...paymentSaving.value };
      delete saving[row.id];
      paymentSaving.value = saving;
    }
  }

  async function downloadDeclarationFile(url, filename) {
    reportError.value = null;
    try {
      await complianceDeclarationReportApiService.downloadEvidence(url, filename);
    } catch (e) {
      reportError.value = parseApiError(e);
    }
  }

  async function fetchDeclarationReceipt(row) {
    if (!company.value || receiptLoading.value[row.id]) return null;
    receiptLoading.value = { ...receiptLoading.value, [row.id]: true };
    reportError.value = null;
    try {
      return await complianceDeclarationReportApiService.fetchReceiptPdf(
        reportPeriod.value,
        row.id,
      );
    } catch (e) {
      reportError.value = parseApiError(e);
      return null;
    } finally {
      const loading = { ...receiptLoading.value };
      delete loading[row.id];
      receiptLoading.value = loading;
    }
  }

  async function uploadPreetabli(row, file) {
    if (!company.value || !file || preetabliUploading.value[row.id]) return null;
    preetabliUploading.value = { ...preetabliUploading.value, [row.id]: true };
    reportError.value = null;
    try {
      const result = await complianceDeclarationReportApiService.uploadPreetabli({
        period: reportPeriod.value,
        obligationId: row.id,
        file,
      });
      await loadReport();
      return result;
    } catch (e) {
      reportError.value = parseApiError(e);
      return null;
    } finally {
      const loading = { ...preetabliUploading.value };
      delete loading[row.id];
      preetabliUploading.value = loading;
    }
  }

  async function downloadOfficialExport(row, format = "csv") {
    if (!company.value || exportLoading.value[row.id]) return null;
    exportLoading.value = { ...exportLoading.value, [row.id]: true };
    reportError.value = null;
    try {
      return await complianceDeclarationReportApiService.downloadOfficialExport({
        period: reportPeriod.value,
        obligationId: row.id,
        format,
      });
    } catch (e) {
      reportError.value = parseApiError(e);
      return null;
    } finally {
      const loading = { ...exportLoading.value };
      delete loading[row.id];
      exportLoading.value = loading;
    }
  }

  async function init({ tenantPortal = true } = {}) {
    loading.value = true;
    error.value = null;
    try {
      if (tenantPortal) {
        const profile = await tenantProfileApiService.fetchProfile();
        const data = profile?.data ?? profile ?? {};
        company.value = {
          name: data.company_name ?? null,
          country: data.country ?? null,
          country_id: data.country_id ?? null,
          is_active: data.account_status === "Active",
        };
      } else {
        const authStore = useAuthStore();
        company.value = {
          name: authStore.user?.company ?? null,
          country: null,
          country_id: null,
          is_active: true,
        };
      }

      if (tenantPortal && !company.value?.country_id) {
        obligations.value = [];
        return;
      }

      obligations.value = await complianceObligationApiService.fetchObligations({
        ...(company.value.country_id
          ? { country_id: company.value.country_id }
          : {}),
        is_active: true,
      });
      await loadReport();
    } catch (e) {
      error.value = parseApiError(e);
      obligations.value = [];
    } finally {
      loading.value = false;
    }
  }

  return {
    company,
    obligations,
    deadlines,
    filteredDeadlines,
    overdueCount,
    dueSoonCount,
    thisMonthCount,
    reportPeriod,
    report,
    reportLoading,
    reportError,
    pdfLoading,
    receiptLoading,
    exportLoading,
    preetabliUploading,
    paymentUpdating,
    filingUpdating,
    paymentSaving,
    loadReport,
    downloadReportPdf,
    updateDeclarationPayment,
    updateDeclarationFiling,
    recordDeclarationPayment,
    downloadDeclarationFile,
    fetchDeclarationReceipt,
    uploadPreetabli,
    downloadOfficialExport,
    typeFilter,
    loading,
    error,
    init,
  };
});

function currentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
