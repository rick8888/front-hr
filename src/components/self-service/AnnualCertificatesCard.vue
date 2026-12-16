<template>
  <section v-if="years.length || error" class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
    <h2 class="text-sm font-semibold text-neutral-900">{{ t("payslips.certificates.title") }}</h2>
    <p class="mt-1 text-sm text-neutral-600">{{ t("payslips.certificates.subtitle") }}</p>
    <p v-if="error" class="mt-3 text-sm text-error-700" role="alert">{{ error }}</p>
    <ul class="mt-3 divide-y divide-neutral-100">
      <li v-for="y in years" :key="y.year" class="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
        <span>
          <span class="font-medium text-neutral-900">{{ y.year }}</span>
          <span class="ml-2 text-neutral-500">
            {{ t(y.provisional ? "payslips.certificates.provisional" : "payslips.certificates.months", { count: y.months }) }}
          </span>
        </span>
        <button
          type="button"
          class="btn-outline text-xs"
          :disabled="downloading !== null"
          :aria-label="`${t('payslips.action.downloadPdf')} ${y.year}`"
          @click="download(y.year)"
        >
          {{ downloading === y.year ? t("common.loading") : t("payslips.action.downloadPdf") }}
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useI18n } from "../../i18n/index.js";
import { parseApiError } from "../../utils/apiErrors.js";
import { payslipsApiService } from "../../pages/self-service/services/payslips.api.service.js";

/** Attestations annuelles de rémunérations du salarié connecté (masquée s'il n'en a aucune). */
const { t } = useI18n();
const years = ref([]);
const downloading = ref(null);
const error = ref("");

async function download(year) {
  downloading.value = year;
  error.value = "";
  try {
    await payslipsApiService.downloadAnnualCertificate(year);
  } catch (e) {
    error.value = parseApiError(e);
  } finally {
    downloading.value = null;
  }
}

onMounted(async () => {
  try {
    years.value = await payslipsApiService.fetchAnnualCertificates();
  } catch (e) {
    error.value = parseApiError(e);
  }
});
</script>
