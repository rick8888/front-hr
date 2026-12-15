<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero :title="t('admin.attendance.reports.daily.title')" :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('admin.attendance.reports.daily.crumb') }]">
      <template #actions>
        <button type="button" class="btn-outline" :aria-expanded="filtersOpen" @click="filtersOpen = !filtersOpen">
          <ListFilter class="h-4 w-4" aria-hidden="true" />
          {{ t("common.filters") }}
        </button>
      </template>
    </PageHero>

    <div v-if="error" class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700">{{ error }}</div>

    <section v-show="filtersOpen" class="panel mb-4 grid gap-3 px-4 py-3 sm:grid-cols-[repeat(2,minmax(0,15rem))_auto] sm:items-end" :aria-label="t('common.filters')">
      <div>
        <label for="daily-filter-date" class="label-base">{{ t("common.date") }}</label>
        <input id="daily-filter-date" v-model="dateFilter" type="date" class="input-base" />
      </div>
      <div>
        <label for="daily-filter-employee" class="label-base">{{ t("common.employee") }}</label>
        <select id="daily-filter-employee" v-model="employeeFilter" class="input-base">
          <option value="">{{ t("admin.attendance.reports.allEmployees") }}</option>
          <option v-for="employee in employees" :key="employee.id" :value="employee.id">{{ employee.name || employee.full_name }}</option>
        </select>
      </div>
      <div>
        <button type="button" class="btn-primary" @click="loadData()">{{ t("common.applyFilters") }}</button>
      </div>
    </section>

    <ListingTableShell
      search-id="report-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.reports.daily.title')"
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
              <th>{{ t("admin.attendance.col.employee") }}</th><th>{{ t("common.date") }}</th>
              <th>{{ t("admin.attendance.col.checkIn") }}</th><th>{{ t("admin.attendance.col.checkOut") }}</th>
              <th>{{ t("admin.attendance.col.shift") }}</th><th>{{ t("admin.attendance.reports.workingHrs") }}</th>
              <th>{{ t("admin.attendance.col.late") }}</th><th>{{ t("admin.attendance.col.earlyOut") }}</th>
              <th>{{ t("admin.attendance.col.overtime") }}</th><th>{{ t("common.status") }}</th>
              <th>{{ t("admin.attendance.reports.location") }}</th><th>{{ t("common.actions") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td colspan="12" class="!py-12 text-center text-neutral-500">{{ t("common.loading") }}</td></tr>
            <tr v-else-if="!paginated.length"><td colspan="12" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.reports.daily.empty") }}</td></tr>
            <template v-else>
              <tr v-for="record in paginated" :key="record.id">
                <td class="font-medium">{{ record.employee }}</td>
                <td>{{ record.date }}</td>
                <td>{{ formatTime(record.checkIn) }}</td>
                <td>{{ formatTime(record.checkOut) }}</td>
                <td>{{ record.shift }}</td>
                <td>{{ formatMinutes(record.workingMinutes) }}</td>
                <td>{{ formatMinutes(record.lateMinutes) }}</td>
                <td>{{ formatMinutes(record.earlyOutMinutes) }}</td>
                <td>{{ formatMinutes(record.overtimeMinutes) }}</td>
                <td><span :class="statusClass(record.status)" class="badge">{{ statusLabel(record.status) }}</span></td>
                <td>{{ record.location }}</td>
                <td>
                  <RouterLink
                    to="/attendance"
                    class="btn-icon"
                    :title="t('common.view')"
                    :aria-label="t('common.view')"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </RouterLink>
                </td>
              </tr>
            </template>
          </tbody>
    </ListingTableShell>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { formatMinutes, useAttendanceRecords } from "../composables/useAttendanceRecords.js";
import { useI18n } from "../../../i18n/index.js";
import { ListFilter } from "lucide-vue-next";
import PageHero from "../../../components/common/PageHero.vue";
import ListingTableShell from "../../../components/leave-management/ListingTableShell.vue";

const { t, bcp47 } = useI18n();

const filtersOpen = ref(false);
const {
  employees, loading, error, dateFilter, employeeFilter, search, page, pageSize,
  filtered, totalPages, start, end, paginated, loadData, loadReferenceData,
} = useAttendanceRecords();

function formatTime(value) {
  if (!value) return "—";
  const [hours, minutes] = value.split(":");
  return new Date(2000, 0, 1, Number(hours), Number(minutes))
    .toLocaleTimeString(bcp47.value, { hour: "numeric", minute: "2-digit" });
}

function statusLabel(status) {
  return {
    on_time: t("admin.attendance.status.onTime"),
    late: t("admin.attendance.status.late"),
    half_day: t("admin.attendance.status.halfDay"),
    leave: t("admin.attendance.status.leave"),
    absent: t("admin.attendance.status.absent"),
  }[status] || status;
}

function statusClass(status) {
  if (status === "on_time") return "bg-success-100 text-success-700";
  if (status === "late") return "bg-warning-100 text-warning-700";
  if (status === "half_day") return "bg-primary-100 text-primary-700";
  if (status === "leave") return "bg-info-100 text-info-700";
  return "bg-error-100 text-error-700";
}

onMounted(() => {
  loadData();
  loadReferenceData();
});
</script>
