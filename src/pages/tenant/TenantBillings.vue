<template>
  <div class="px-4 py-4 sm:px-6 sm:py-6">
    <div class="max-w-7xl mx-auto space-y-6">
      <header class="text-center">
        <h1 class="text-2xl font-bold text-neutral-900 md:text-3xl">
          {{ t("tenant.billings.title") }}
        </h1>
        <p class="mt-2 text-sm text-neutral-500">
          {{ t("tenant.billings.subtitle") }}
        </p>
      </header>

      <div
        v-if="error"
        class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {{ error }}
      </div>

      <section class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <TenantBillingsKpiCard
          :label="t('tenant.billings.totalPaid')"
          :value="kpis.paid"
          :loading="loading"
          tone="success"
          icon="check"
        />
        <TenantBillingsKpiCard
          :label="t('tenant.billings.pendingPayments')"
          :value="kpis.pending"
          :loading="loading"
          tone="warning"
          icon="clock"
        />
        <TenantBillingsKpiCard
          :label="t('tenant.billings.totalPayments')"
          :value="String(kpis.count)"
          :loading="loading"
          tone="info"
          icon="receipt"
        />
      </section>

      <TenantPaymentHistoryCard
        v-model:search-query="searchQuery"
        :rows="filteredRows"
        :loading="loading"
        :downloading-id="downloadingId"
        @view="onView"
        @download="onDownload"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import TenantBillingsKpiCard from "../../components/tenant/TenantBillingsKpiCard.vue";
import TenantPaymentHistoryCard from "../../components/tenant/TenantPaymentHistoryCard.vue";
import { useTenantBillings } from "../../composables/useTenantBillings.js";
import { tenantInvoicesApiService } from "./services/tenant-invoices.api.service.js";
import { useI18n } from "../../i18n/index.js";

const router = useRouter();
const { t } = useI18n();
const { loading, error, kpis, rows, load } = useTenantBillings();
const searchQuery = ref("");
const downloadingId = ref(null);

const filteredRows = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return rows.value;
  return rows.value.filter((r) => {
    const haystack = [
      r.paymentId,
      r.description,
      r.amount,
      r.statusCode || r.status,
      r.date,
      r.invoiceNumber,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
});

function onView(row) {
  if (!row?.invoiceId) return;
  router.push({
    name: "TenantBillingInvoiceView",
    params: { id: row.invoiceId },
  });
}

async function onDownload(row) {
  if (!row?.invoiceId) return;
  downloadingId.value = row.invoiceId;
  error.value = "";
  try {
    const fallback = `${row.invoiceNumber || `invoice-${row.invoiceId}`}.pdf`;
    await tenantInvoicesApiService.downloadInvoicePdf(row.invoiceId, fallback);
  } catch (e) {
    error.value =
      e.message ||
      e.response?.data?.message ||
      t("tenant.invoices.downloadError");
  } finally {
    downloadingId.value = null;
  }
}

onMounted(() => {
  load();
});
</script>
