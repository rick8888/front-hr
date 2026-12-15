<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.attendance.reports.dept.title')" :breadcrumbs="[{ label: t('admin.attendance.reports.dept.crumbAttendance'), to: '/attendance' }, { label: t('admin.attendance.reports.dept.crumb') }]" />

    <div v-if="error" class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700">{{ error }}</div>

    <SummaryBand :items="summaryItems" :loading="loading" />

    <CollapsibleFilters class="mb-4">
    <section class="panel px-4 py-3" :aria-label="t('common.filters')">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.startDate") }}
          <input v-model="startDate" type="date" class="input-base min-w-0 mt-1" />
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.endDate") }}
          <input v-model="endDate" type="date" class="input-base min-w-0 mt-1" />
        </label>
        <label class="block text-xs font-medium text-neutral-600">
          {{ t("admin.attendance.reports.dept.selectDepartments") }}
          <select v-model="departmentFilter" class="input-base mt-1">
            <option value="">{{ t("admin.attendance.reports.allDepartments") }}</option>
            <option v-for="dept in departmentsList" :key="dept.id" :value="dept.name">
              {{ dept.name }}
            </option>
          </select>
        </label>
        <button type="button" class="btn-outline" :disabled="loading" @click="applyFilters">
          <ListFilter class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.reports.dept.apply") }}
        </button>
      </div>
    </section>
    </CollapsibleFilters>

    <!-- Charts -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.dept.chart.rate") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <BarChart v-else :items="attendanceRateChart" />
      </div>
      <div class="panel p-4">
        <h3 class="mb-3 text-sm font-semibold text-neutral-900">{{ t("admin.attendance.reports.dept.chart.hours") }}</h3>
        <div v-if="loading" class="flex h-56 flex-col items-center justify-center gap-3 text-sm text-neutral-500">
          <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500" />
          {{ t("common.loading") }}
        </div>
        <HorizontalBarChart v-else-if="workingHoursChart.length" :items="workingHoursChart" />
        <div v-else class="h-56 flex flex-col items-center justify-center gap-2 text-sm text-neutral-400">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {{ t("admin.attendance.reports.dept.noPeriodData") }}
        </div>
      </div>
    </div>

    <ListingTableShell
      search-id="report-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.reports.dept.tableTitle')"
      :subtitle="rangeLabel"
      :total="filtered.length"
      :range-from="filtered.length ? start + 1 : 0"
      :range-to="end"
      :current-page="page"
      :page-count="totalPages"
      :page-size="pageSize"
      :search-query="search"
      :page-size-options="[10, 25, 50, 100]"
      @update:current-page="page = $event"
      @update:page-size="pageSize = $event"
      @update:search-query="search = $event"
    >
          <thead>
            <tr>
              <th>{{ t("admin.attendance.reports.dept.col.rank") }}</th>
              <th>{{ t("common.department") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.employees") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.rate") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.present") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.workingHours") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.late") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.overtime") }}</th>
              <th>{{ t("admin.attendance.reports.dept.col.punctuality") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" class="!py-12 text-center text-neutral-500">
                <span class="inline-flex items-center gap-2">
                  <span
                    class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-secondary-500"
                    aria-hidden="true"
                  />
                  {{ t("common.loading") }}
                </span>
              </td>
            </tr>
            <tr v-else-if="!paginated.length">
              <td colspan="9" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.reports.dept.empty") }}</td>
            </tr>
            <template v-else>
              <tr v-for="row in paginated" :key="row.name">
                <td>
                  <span v-if="row.rank === 1" :title="t('admin.attendance.reports.dept.bestTitle')">
                    <svg class="w-5 h-5 text-warning-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M5 3h14v2h3v3c0 2.21-1.79 4-4 4h-.35A6.995 6.995 0 0113 16.92V19h4v2H7v-2h4v-2.08A6.995 6.995 0 016.35 12H6c-2.21 0-4-1.79-4-4V5h3V3zm0 4H4v1c0 1.1.9 2 2 2h.06A7.02 7.02 0 016 8.5V7zm14 0v1.5c0 .52-.06 1.02-.17 1.5H19c1.1 0 2-.9 2-2V7h-2z" />
                    </svg>
                  </span>
                  <span v-else class="text-neutral-500 font-medium">#{{ row.rank }}</span>
                </td>
                <td>
                  <p class="font-semibold text-neutral-900">{{ row.name }}</p>
                  <p class="text-xs text-neutral-500">{{ row.code }}</p>
                </td>
                <td>
                  <span class="badge badge-primary min-w-[28px] justify-center">
                    {{ row.employees }}
                  </span>
                </td>
                <td>
                  <div class="flex items-center gap-2">
                    <span
                      class="inline-flex px-2 py-0.5 rounded text-xs font-semibold"
                      :class="rateClass(row.attendanceRate)"
                    >
                      {{ row.attendanceRate }}%
                    </span>
                    <div class="w-20 bg-neutral-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        class="h-full rounded-full"
                        :class="rateBarClass(row.attendanceRate)"
                        :style="{ width: `${row.attendanceRate}%` }"
                      ></div>
                    </div>
                  </div>
                </td>
                <td class="text-info-600 font-semibold">{{ row.presentDays }}</td>
                <td>
                  <span class="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-info-50 text-info-700">
                    {{ formatWorkingHours(row.workingMinutes) }}
                  </span>
                </td>
                <td>
                  <span class="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-warning-50 text-warning-700">
                    {{ t("admin.attendance.reports.dept.instances", { count: row.lateInstances }) }}
                  </span>
                  <p class="text-xs text-neutral-500 mt-1">{{ t("admin.attendance.reports.dept.avgMinutes", { value: row.avgLateMinutes }) }}</p>
                </td>
                <td>
                  <span class="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-success-50 text-success-700">
                    {{ formatWorkingHours(row.overtimeMinutes) }}
                  </span>
                  <p class="text-xs text-neutral-500 mt-1">{{ t("admin.attendance.reports.dept.avgMinutes", { value: row.avgOvertimeMinutes }) }}</p>
                </td>
                <td>
                  <span
                    class="inline-flex px-2.5 py-1 rounded text-xs font-bold text-white"
                    :class="punctualityClass(row.punctualityScore)"
                  >
                    {{ row.punctualityScore }}%
                  </span>
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>
  </div>
</template>

<script setup>
import CollapsibleFilters from "../../../components/common/CollapsibleFilters.vue";
import { computed, onMounted } from "vue";
import {
  formatWorkingHours,
  useDepartmentComparison,
} from "../composables/useDepartmentComparison.js";
import { BarChart, HorizontalBarChart } from "./charts.js";
import { useI18n } from "../../../i18n/index.js";
import { ListFilter } from "lucide-vue-next";
import PageHero from "../../../components/common/PageHero.vue";
import SummaryBand from "../../../components/common/SummaryBand.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";

const { t, bcp47 } = useI18n();

const {
  departmentsList,
  loading,
  error,
  startDate,
  endDate,
  departmentFilter,
  appliedRange,
  search,
  page,
  pageSize,
  kpis,
  attendanceRateChart,
  workingHoursChart,
  filtered,
  totalPages,
  start,
  end,
  paginated,
  loadData,
  applyFilters,
} = useDepartmentComparison();

const rangeLabel = computed(() => {
  const format = (value) =>
    new Date(`${value}T12:00:00`).toLocaleDateString(bcp47.value, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  return `${format(appliedRange.value.from)} - ${format(appliedRange.value.to)}`;
});

function rateClass(rate) {
  if (rate >= 75) return "bg-success-50 text-success-700";
  if (rate >= 50) return "bg-warning-50 text-warning-700";
  return "bg-error-50 text-error-600";
}

function rateBarClass(rate) {
  if (rate >= 75) return "bg-success-500";
  if (rate >= 50) return "bg-warning-500";
  return "bg-error-500";
}

function punctualityClass(score) {
  if (score >= 80) return "bg-success-500";
  if (score >= 50) return "bg-warning-500";
  return "bg-error-500";
}

onMounted(() => {
  loadData();
});

const summaryItems = computed(() => [
    {
      key: "best",
      label: t("admin.attendance.reports.dept.kpi.best"),
      value: kpis.value.best ? `${kpis.value.best.attendanceRate}%` : "0%",
      hint: kpis.value.best?.name || "—",
      dot: "bg-success-600",
    },
    {
      key: "needs",
      label: t("admin.attendance.reports.dept.kpi.needs"),
      value: kpis.value.worst ? `${kpis.value.worst.attendanceRate}%` : "0%",
      hint: kpis.value.worst?.name || "—",
      dot: "bg-error-600",
    },
    { key: "avg", label: t("admin.attendance.reports.dept.kpi.avg"), value: `${kpis.value.averageAttendance}%` },
    {
      key: "hours",
      label: t("admin.attendance.reports.dept.kpi.workingHours"),
      value: formatWorkingHours(kpis.value.totalWorkingMinutes),
    },
  ]);
</script>
