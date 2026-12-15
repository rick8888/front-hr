<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.leave.reports.compliance.title')" :breadcrumbs="breadcrumbs" />

    <div
      v-if="error"
      class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
      role="alert"
    >
      {{ error }}
    </div>

    <SummaryBand :items="summaryItems" :loading="loading" />

    <div class="space-y-4">
      <!-- Reports arrivant à expiration -->
      <ListingTableShell
        v-model:current-page="expiringTable.page"
        v-model:page-size="expiringTable.pageSize"
        v-model:search-query="expiringTable.searchQuery"
        :title="t('admin.leave.reports.compliance.section.expiring')"
        :subtitle="t('admin.leave.reports.compliance.expiringHint')"
        :count="kpis.expiringSoon"
        :total="expiringTable.total"
        :range-from="expiringTable.range.from"
        :range-to="expiringTable.range.to"
        :page-count="expiringTable.pageCount"
        :page-size-options="PAGE_SIZES"
        :search-placeholder="t('common.search')"
        search-id="compliance-expiring-search"
        add-button-label=""
      >
        <thead>
          <tr>
            <th class="w-12">#</th>
            <th>{{ t("admin.leave.col.employee") }}</th>
            <th>{{ t("admin.leave.col.leaveType") }}</th>
            <th class="num">{{ t("admin.leave.reports.compliance.col.cfLeaves") }}</th>
            <th>{{ t("admin.leave.reports.compliance.col.expiry") }}</th>
            <th>{{ t("admin.leave.reports.compliance.col.urgency") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="6" class="!py-10 text-center text-neutral-500">{{ t("common.loading") }}</td>
          </tr>
          <tr v-else-if="!expiringTable.paginated.length">
            <td colspan="6" class="!py-10 text-center text-neutral-500">{{ t("admin.leave.reports.empty") }}</td>
          </tr>
          <tr v-for="(row, index) in expiringTable.paginated" v-else :key="row.id">
            <td class="tabular-nums text-neutral-500">{{ expiringTable.range.from + index }}</td>
            <td>
              <p class="font-medium text-neutral-900">{{ row.employee }}</p>
              <p class="text-xs tabular-nums text-neutral-500">{{ row.employeeCode }}</p>
            </td>
            <td>{{ row.leaveType }}</td>
            <td class="num">{{ row.cfLeaves }}</td>
            <td class="whitespace-nowrap">{{ row.expiryLabel }}</td>
            <td>
              <span :class="urgencyClass(row.urgencyTone)">{{ row.urgencyLabel }}</span>
            </td>
          </tr>
        </tbody>
      </ListingTableShell>

      <!-- Éligibles à l'encaissement -->
      <ListingTableShell
        v-model:current-page="encashmentTable.page"
        v-model:page-size="encashmentTable.pageSize"
        v-model:search-query="encashmentTable.searchQuery"
        :title="t('admin.leave.reports.compliance.section.encashment')"
        :subtitle="t('admin.leave.reports.compliance.encashmentHint')"
        :count="kpis.encashmentEligible"
        :total="encashmentTable.total"
        :range-from="encashmentTable.range.from"
        :range-to="encashmentTable.range.to"
        :page-count="encashmentTable.pageCount"
        :page-size-options="PAGE_SIZES"
        :search-placeholder="t('common.search')"
        search-id="compliance-encashment-search"
        add-button-label=""
      >
        <thead>
          <tr>
            <th class="w-12">#</th>
            <th>{{ t("admin.leave.col.employee") }}</th>
            <th>{{ t("admin.leave.col.leaveType") }}</th>
            <th class="num">{{ t("admin.leave.reports.compliance.col.available") }}</th>
            <th class="num">{{ t("admin.leave.reports.compliance.col.maxEncashment") }}</th>
            <th class="num">{{ t("admin.leave.reports.compliance.col.eligible") }}</th>
            <th>{{ t("common.status") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="7" class="!py-10 text-center text-neutral-500">{{ t("common.loading") }}</td>
          </tr>
          <tr v-else-if="!encashmentTable.paginated.length">
            <td colspan="7" class="!py-10 text-center text-neutral-500">{{ t("admin.leave.reports.empty") }}</td>
          </tr>
          <tr v-for="(row, index) in encashmentTable.paginated" v-else :key="row.id">
            <td class="tabular-nums text-neutral-500">{{ encashmentTable.range.from + index }}</td>
            <td>
              <p class="font-medium text-neutral-900">{{ row.employee }}</p>
              <p class="text-xs tabular-nums text-neutral-500">{{ row.employeeCode }}</p>
            </td>
            <td>{{ row.leaveType }}</td>
            <td class="num">{{ row.availableLabel }}</td>
            <td class="num">{{ row.maxEncashmentLabel }}</td>
            <td class="num">{{ row.eligibleLabel }}</td>
            <td>
              <span class="badge-success">{{ row.statusLabel }}</span>
            </td>
          </tr>
        </tbody>
      </ListingTableShell>

      <!-- Alertes de politique -->
      <ListingTableShell
        v-model:current-page="alertsTable.page"
        v-model:page-size="alertsTable.pageSize"
        v-model:search-query="alertsTable.searchQuery"
        :title="t('admin.leave.reports.compliance.section.alerts')"
        :subtitle="t('admin.leave.reports.compliance.alertsHint')"
        :count="kpis.policyAlerts"
        :total="alertsTable.total"
        :range-from="alertsTable.range.from"
        :range-to="alertsTable.range.to"
        :page-count="alertsTable.pageCount"
        :page-size-options="PAGE_SIZES"
        :search-placeholder="t('common.search')"
        search-id="compliance-alerts-search"
        add-button-label=""
      >
        <thead>
          <tr>
            <th class="w-12">#</th>
            <th>{{ t("admin.leave.col.employee") }}</th>
            <th>{{ t("admin.leave.col.leaveType") }}</th>
            <th>{{ t("admin.leave.reports.dateRange") }}</th>
            <th class="num">{{ t("admin.leave.reports.compliance.col.days") }}</th>
            <th>{{ t("admin.leave.reports.compliance.col.alerts") }}</th>
            <th>{{ t("common.status") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="7" class="!py-10 text-center text-neutral-500">{{ t("common.loading") }}</td>
          </tr>
          <tr v-else-if="!alertsTable.paginated.length">
            <td colspan="7" class="!py-10 text-center text-neutral-500">{{ t("admin.leave.reports.empty") }}</td>
          </tr>
          <tr v-for="(row, index) in alertsTable.paginated" v-else :key="row.id">
            <td class="tabular-nums text-neutral-500">{{ alertsTable.range.from + index }}</td>
            <td>
              <p class="font-medium text-neutral-900">{{ row.employee }}</p>
              <p class="text-xs tabular-nums text-neutral-500">{{ row.employeeCode }}</p>
            </td>
            <td>{{ row.leaveType }}</td>
            <td class="whitespace-nowrap">{{ row.dateRange }}</td>
            <td class="num">{{ row.days }}</td>
            <td>
              <div class="flex flex-wrap gap-1">
                <span v-for="alert in row.alerts" :key="alert" class="badge-primary">{{ alert }}</span>
              </div>
            </td>
            <td>{{ row.statusLabel }}</td>
          </tr>
        </tbody>
      </ListingTableShell>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from "vue";
import PageHero from "../../../components/common/PageHero.vue";
import SummaryBand from "../../../components/common/SummaryBand.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";
import { useLeaveComplianceReport } from "../../leave/composables/useLeaveComplianceReport.js";
import { useI18n } from "../../../i18n/index.js";

const { t } = useI18n();

const {
  loading,
  error,
  kpis,
  loadData,
  expiringTable,
  encashmentTable,
  alertsTable,
} = useLeaveComplianceReport();

/** Mêmes tailles de page que l'ancienne version. */
const PAGE_SIZES = [10, 25, 50, 100];

const URGENCY_BADGE = { red: "badge-error", amber: "badge-warning", blue: "badge-primary" };

function urgencyClass(tone) {
  return URGENCY_BADGE[tone] || "badge-neutral";
}

const breadcrumbs = computed(() => [
  { label: t("admin.leave.management"), to: "/leave-requests" },
  { label: t("admin.leave.reportsCrumb") },
]);

const summaryItems = computed(() => [
  {
    key: "expiring",
    label: t("admin.leave.reports.compliance.kpi.expiring"),
    hint: t("admin.leave.reports.compliance.kpi.expiringHint"),
    value: kpis.value.expiringSoon,
    dot: "bg-error-600",
  },
  {
    key: "encashment",
    label: t("admin.leave.reports.compliance.kpi.encashment"),
    hint: t("admin.leave.reports.compliance.kpi.encashmentHint"),
    value: kpis.value.encashmentEligible,
    dot: "bg-warning-600",
  },
  {
    key: "alerts",
    label: t("admin.leave.reports.compliance.kpi.alerts"),
    hint: t("admin.leave.reports.compliance.kpi.alertsHint"),
    value: kpis.value.policyAlerts,
    dot: "bg-primary-600",
  },
]);

onMounted(loadData);
</script>
