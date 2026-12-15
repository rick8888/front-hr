<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero
      :title="t('admin.attendance.title')"
      :breadcrumbs="[{ label: t('admin.attendance.breadcrumb') }]"
    >
      <template #actions>
        <button type="button" class="btn-primary" :disabled="loading" @click="openCreate">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.addRecord") }}
        </button>
      </template>
    </PageHero>

    <div
      v-if="error"
      class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- Filtres (appliqués immédiatement) -->
    <CollapsibleFilters class="mb-4">
    <section class="panel grid gap-3 px-4 py-3 sm:grid-cols-2 xl:grid-cols-4">
      <div>
        <label for="att-filter-date" class="label-base">{{ t("admin.attendance.selectDate") }}</label>
        <input id="att-filter-date" v-model="dateFilter" type="date" class="input-base" @change="loadData()" />
      </div>
      <div>
        <label for="att-filter-user" class="label-base">{{ t("admin.attendance.selectUser") }}</label>
        <select id="att-filter-user" v-model="employeeFilter" class="input-base" @change="loadData()">
          <option value="">{{ t("admin.attendance.allUsers") }}</option>
          <option v-for="employee in employees" :key="employee.id" :value="employee.id">
            {{ employee.name || employee.full_name }}
          </option>
        </select>
      </div>
      <div>
        <label for="att-filter-status" class="label-base">{{ t("admin.attendance.selectStatus") }}</label>
        <select id="att-filter-status" v-model="statusFilter" class="input-base" @change="loadData()">
          <option value="">{{ t("admin.attendance.allStatuses") }}</option>
          <option value="on_time">{{ t("admin.attendance.status.onTime") }}</option>
          <option value="late">{{ t("admin.attendance.status.late") }}</option>
          <option value="half_day">{{ t("admin.attendance.status.halfDay") }}</option>
          <option value="leave">{{ t("admin.attendance.status.leave") }}</option>
          <option value="absent">{{ t("admin.attendance.status.absent") }}</option>
        </select>
      </div>
      <div>
        <label for="att-filter-review" class="label-base">{{ t("admin.attendance.review.filter") }}</label>
        <select id="att-filter-review" v-model="reviewFilter" class="input-base" @change="loadData()">
          <option value="">{{ t("admin.attendance.review.all") }}</option>
          <option value="1">{{ t("admin.attendance.review.only") }}</option>
        </select>
      </div>
    </section>
    </CollapsibleFilters>

    <ListingTableShell
      search-id="attendance-search"
      :search-placeholder="t('common.search')"
      add-button-label=""
      :title="t('admin.attendance.recordsTitle')"
      :count="loading ? null : filtered.length"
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
          <th>{{ t("admin.attendance.col.id") }}</th>
          <th>{{ t("admin.attendance.col.employee") }}</th>
          <th>{{ t("admin.attendance.col.status") }}</th>
          <th>{{ t("admin.attendance.col.shift") }}</th>
          <th class="num">{{ t("admin.attendance.col.checkIn") }}</th>
          <th class="num">{{ t("admin.attendance.col.checkOut") }}</th>
          <th class="num">{{ t("admin.attendance.col.late") }}</th>
          <th class="num">{{ t("admin.attendance.col.earlyOut") }}</th>
          <th class="num">{{ t("admin.attendance.col.overtime") }}</th>
          <th class="num">{{ t("admin.attendance.col.break") }}</th>
          <th class="text-right">{{ t("common.actions") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="11" class="!py-12 text-center text-neutral-500">{{ t("common.loading") }}</td>
        </tr>
        <tr v-else-if="!paginated.length">
          <td colspan="11" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.empty") }}</td>
        </tr>
        <template v-else>
          <tr v-for="record in paginated" :key="record.id">
            <td class="tabular-nums text-neutral-500">{{ record.id }}</td>
            <td>
              <p class="font-medium text-neutral-900">{{ record.employee }}</p>
              <p class="text-xs tabular-nums text-neutral-500">{{ record.employeeCode }}</p>
            </td>
            <td>
              <span :class="STATUS_BADGE[record.status] || 'badge-neutral'">{{ statusLabel(record.status) }}</span>
              <div v-if="record.needsReview" class="mt-1">
                <span class="badge-warning" :title="eventsSummary(record)">
                  {{ t("admin.attendance.review.badge") }}
                </span>
                <p class="mt-0.5 text-xs text-warning-700">{{ flagsLabel(record.reviewFlags) }}</p>
              </div>
              <div v-if="record.clockEvents.length" class="mt-1 flex flex-wrap gap-x-2 text-xs">
                <a
                  v-for="event in record.clockEvents.filter((e) => e.latitude !== null && e.latitude !== undefined)"
                  :key="event.id"
                  :href="mapUrl(event)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-primary-700 underline-offset-2 hover:underline"
                >
                  {{ t(`admin.attendance.review.event.${event.type}`) }}{{ event.distance_m ? ` (${event.distance_m} m)` : "" }}
                </a>
              </div>
            </td>
            <td>{{ record.shift }}</td>
            <td class="num">{{ formatTime(record.checkIn) }}</td>
            <td class="num">{{ formatTime(record.checkOut) }}</td>
            <td class="num">{{ formatMinutes(record.lateMinutes) }}</td>
            <td class="num">{{ formatMinutes(record.earlyOutMinutes) }}</td>
            <td class="num">{{ formatMinutes(record.overtimeMinutes) }}</td>
            <td class="num">{{ formatMinutes(record.breakMinutes) }}</td>
            <td class="text-right">
              <div class="inline-flex items-center gap-0.5">
                <button
                  v-if="record.needsReview"
                  type="button"
                  class="btn-icon hover:text-success-700"
                  :title="t('admin.attendance.review.mark')"
                  :aria-label="t('admin.attendance.review.mark')"
                  :disabled="reviewing === record.id"
                  @click="markReviewed(record)"
                >
                  <Check class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="btn-icon"
                  :title="t('admin.attendance.edit')"
                  :aria-label="t('admin.attendance.edit')"
                  @click="openEdit(record)"
                >
                  <Pencil class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="btn-icon hover:bg-error-50 hover:text-error-700"
                  :title="t('admin.attendance.delete')"
                  :aria-label="t('admin.attendance.delete')"
                  @click="requestDelete(record)"
                >
                  <Trash2 class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </ListingTableShell>

    <Modal
      v-model="modalOpen"
      :title="editingId ? t('admin.attendance.modal.edit') : t('admin.attendance.modal.add')"
      size="lg"
      :close-label="t('common.close')"
      hide-footer
    >
      <form id="attendance-record-form" class="space-y-4" @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="att-form-date" class="label-base">{{ t("admin.attendance.modal.date") }}</label>
            <input id="att-form-date" v-model="form.date" type="date" class="input-base" />
          </div>
          <div>
            <label for="att-form-employee" class="label-base">{{ t("admin.attendance.modal.employee") }}</label>
            <select id="att-form-employee" v-model="form.employeeId" class="input-base">
              <option value="">{{ t("admin.attendance.modal.selectEmployee") }}</option>
              <option v-for="employee in employees" :key="employee.id" :value="employee.id">{{ employee.name || employee.full_name }}</option>
            </select>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="att-form-shift" class="label-base">{{ t("admin.attendance.col.shift") }}</label>
            <select id="att-form-shift" v-model="form.shiftId" class="input-base">
              <option value="">{{ t("admin.attendance.modal.none") }}</option>
              <option v-for="shift in shifts" :key="shift.id" :value="shift.id">{{ shift.name }}</option>
            </select>
          </div>
          <div>
            <label for="att-form-site" class="label-base">{{ t("admin.attendance.modal.location") }}</label>
            <select id="att-form-site" v-model="form.siteId" class="input-base">
              <option value="">{{ t("admin.attendance.modal.noLocation") }}</option>
              <option v-for="site in sites" :key="site.id" :value="site.id">{{ site.name }}</option>
            </select>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="att-form-in" class="label-base">{{ t("admin.attendance.modal.checkIn") }}</label>
            <input id="att-form-in" v-model="form.checkIn" type="time" class="input-base" />
          </div>
          <div>
            <label for="att-form-out" class="label-base">{{ t("admin.attendance.modal.checkOut") }}</label>
            <input id="att-form-out" v-model="form.checkOut" type="time" class="input-base" />
          </div>
        </div>

        <div>
          <label for="att-form-status" class="label-base">{{ t("admin.attendance.modal.status") }}</label>
          <select id="att-form-status" v-model="form.status" class="input-base">
            <option value="on_time">{{ t("admin.attendance.status.onTime") }}</option>
            <option value="late">{{ t("admin.attendance.status.late") }}</option>
            <option value="half_day">{{ t("admin.attendance.status.halfDay") }}</option>
            <option value="leave">{{ t("admin.attendance.status.leave") }}</option>
            <option value="absent">{{ t("admin.attendance.status.absent") }}</option>
          </select>
        </div>
      </form>

      <template #footer>
        <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3">
          <button type="button" class="btn-outline" @click="modalOpen = false">
            {{ t("common.cancel") }}
          </button>
          <button type="submit" form="attendance-record-form" class="btn-primary">
            {{ t("common.confirm") }}
          </button>
        </div>
      </template>
    </Modal>

    <ConfirmDialog
      v-model="deleteOpen"
      :title="t('admin.attendance.deleteTitle')"
      :message="t('admin.attendance.deleteMessage', { name: deleteTarget?.employee || '' })"
      variant="danger"
      :busy="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup>
import CollapsibleFilters from "../components/common/CollapsibleFilters.vue";
import { onMounted } from "vue";
import { Check, Pencil, Plus, Trash2 } from "lucide-vue-next";
import Modal from "../components/common/Modal.vue";
import PageHero from "../components/common/PageHero.vue";
import ListingTableShell from "../components/leave-management/ListingTableShell.vue";
import ConfirmDialog from "../components/common/ConfirmDialog.vue";
import { formatMinutes, useAttendanceRecords } from "./attendance/composables/useAttendanceRecords.js";
import { useI18n } from "../i18n/index.js";

const { t, bcp47 } = useI18n();

const {
  employees, shifts, sites, loading, deleting, error, dateFilter, employeeFilter,
  statusFilter, search, page, pageSize, modalOpen, editingId, form, deleteOpen, deleteTarget,
  filtered, totalPages, start, end, paginated, loadData, loadReferenceData,
  openCreate, openEdit, submit, requestDelete, confirmDelete,
  reviewFilter, reviewing, markReviewed,
} = useAttendanceRecords();

const STATUS_BADGE = {
  on_time: "badge-success",
  late: "badge-warning",
  half_day: "badge-primary",
  leave: "badge-neutral",
  absent: "badge-error",
};

/** Libellés des anomalies relevées au pointage. */
function flagsLabel(flags = []) {
  return flags.map((flag) => t(`admin.attendance.review.flag.${flag}`)).join(" · ");
}

function eventsSummary(record) {
  return record.clockEvents
    .map((e) => {
      const when = e.occurred_at ? new Date(e.occurred_at).toLocaleString(bcp47.value) : "—";
      const sent = e.offline && e.received_at
        ? ` — ${t("admin.attendance.review.sentAt", { date: new Date(e.received_at).toLocaleString(bcp47.value) })}`
        : "";
      const accuracy = e.accuracy_m ? ` — ± ${e.accuracy_m} m` : "";
      return `${t(`admin.attendance.review.event.${e.type}`)} : ${when}${sent}${accuracy}`;
    })
    .join("\n");
}

function mapUrl(event) {
  const lat = Number(event.latitude);
  const lng = Number(event.longitude);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

function formatTime(value) {
  if (!value) return "—";
  const [hours, minutes] = value.split(":");
  const date = new Date(2000, 0, 1, Number(hours), Number(minutes));
  return date.toLocaleTimeString(bcp47.value, { hour: "numeric", minute: "2-digit" });
}

function statusLabel(status) {
  const key = {
    on_time: "onTime",
    late: "late",
    half_day: "halfDay",
    leave: "leave",
    absent: "absent",
  }[status];
  return key ? t(`admin.attendance.status.${key}`) : status || "—";
}

onMounted(() => {
  loadData();
  loadReferenceData();
});
</script>
