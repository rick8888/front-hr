<template>
  <div class="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-5 sm:px-6">
    <PageHero
      :title="t('admin.attendance.devices.title')"
      :subtitle="t('admin.attendance.devices.subtitle')"
      :breadcrumbs="[{ label: t('admin.attendance.breadcrumb'), to: '/attendance' }, { label: t('nav.attendance.devices') }]"
    >
      <template #actions>
        <button type="button" class="btn-outline" @click="importOpen = true">
          <Upload class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.devices.import.open") }}
        </button>
        <button type="button" class="btn-primary" @click="openDevice(null)">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.attendance.devices.add") }}
        </button>
      </template>
    </PageHero>

    <div
      v-if="notice"
      class="mb-4 flex items-start justify-between gap-3 rounded-md border border-success-200 bg-success-50 px-3 py-2.5 text-sm text-success-800"
      role="status"
    >
      <span>{{ notice }}</span>
      <button type="button" class="btn-icon -my-1 h-6 w-6" :aria-label="t('common.close')" @click="notice = ''">
        <X class="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
    <div
      v-if="error"
      class="mb-4 rounded-md border border-error-200 bg-error-50 px-3 py-2.5 text-sm text-error-700"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- Onglets -->
    <div class="mb-4 flex gap-1 border-b border-neutral-200" role="tablist">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        class="-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors"
        :class="
          activeTab === tab.id
            ? 'border-primary-600 text-neutral-900'
            : 'border-transparent text-neutral-500 hover:text-neutral-800'
        "
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
        <span
          v-if="tab.count"
          class="rounded-full px-1.5 text-xs tabular-nums"
          :class="tab.alert ? 'bg-warning-100 text-warning-800' : 'bg-neutral-100 text-neutral-600'"
        >
          {{ tab.count }}
        </span>
      </button>
    </div>

    <!-- Journal des pointages -->
    <template v-if="activeTab === 'punches'">
      <SummaryBand class="mb-4" :items="summaryItems" :loading="punchesLoading && !punchesLoaded" />

      <CollapsibleFilters class="mb-4">
        <div class="panel flex flex-wrap items-end gap-3 p-3">
          <div class="w-full sm:w-44">
            <label for="punch-filter-status" class="label-base">{{ t("common.status") }}</label>
            <select id="punch-filter-status" v-model="filters.status" class="input-base">
              <option value="">{{ t("common.all") }}</option>
              <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`admin.attendance.devices.status.${s}`) }}</option>
            </select>
          </div>
          <div class="w-full sm:w-52">
            <label for="punch-filter-device" class="label-base">{{ t("admin.attendance.devices.col.device") }}</label>
            <select id="punch-filter-device" v-model="filters.device_id" class="input-base">
              <option value="">{{ t("common.all") }}</option>
              <option v-for="d in devices" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
          </div>
          <div class="w-[calc(50%-0.375rem)] sm:w-40">
            <label for="punch-filter-from" class="label-base">{{ t("admin.attendance.devices.from") }}</label>
            <input id="punch-filter-from" v-model="filters.from" type="date" class="input-base" />
          </div>
          <div class="w-[calc(50%-0.375rem)] sm:w-40">
            <label for="punch-filter-to" class="label-base">{{ t("admin.attendance.devices.to") }}</label>
            <input id="punch-filter-to" v-model="filters.to" type="date" class="input-base" />
          </div>
          <div class="flex gap-2 sm:ml-auto">
            <button type="button" class="btn-ghost" :disabled="!hasFilters" @click="resetFilters">
              <RotateCcw class="h-4 w-4" aria-hidden="true" />
              {{ t("common.reset") }}
            </button>
            <button type="button" class="btn-outline" :disabled="reprocessing" @click="reprocess">
              <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': reprocessing }" aria-hidden="true" />
              {{ t("admin.attendance.devices.reprocess") }}
            </button>
          </div>
        </div>
      </CollapsibleFilters>

      <ListingTableShell
        search-id="punch-search"
        :search-placeholder="t('admin.attendance.devices.searchPunches')"
        add-button-label=""
        :title="t('admin.attendance.devices.punchesTitle')"
        :total="punchMeta.total"
        :range-from="punchMeta.from || 0"
        :range-to="punchMeta.to || 0"
        :current-page="punchMeta.current_page"
        :page-count="Math.max(1, punchMeta.last_page)"
        :page-size="pageSize"
        :search-query="search"
        :page-size-options="[25, 50, 100]"
        @update:current-page="loadPunches($event)"
        @update:page-size="pageSize = $event"
        @update:search-query="search = $event"
      >
        <thead>
          <tr>
            <th class="min-w-[130px]">{{ t("admin.attendance.devices.col.punchedAt") }}</th>
            <th class="w-24">{{ t("admin.attendance.devices.col.pin") }}</th>
            <th>{{ t("admin.attendance.devices.col.employee") }}</th>
            <th>{{ t("admin.attendance.devices.col.device") }}</th>
            <th class="w-32">{{ t("admin.attendance.devices.col.state") }}</th>
            <th class="min-w-[160px]">{{ t("common.status") }}</th>
            <th class="w-36 text-right"><span class="sr-only">{{ t("common.actions") }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="punchesLoading && !punches.length">
            <td colspan="7" class="!py-12 text-center text-neutral-500">{{ t("common.loading") }}</td>
          </tr>
          <tr v-else-if="!punches.length">
            <td colspan="7" class="!py-12 text-center text-neutral-500">
              {{ devices.length ? t("admin.attendance.devices.punchesEmpty") : t("admin.attendance.devices.punchesEmptyNoDevice") }}
            </td>
          </tr>
          <tr v-for="p in punches" v-else :key="p.id">
            <td class="whitespace-nowrap tabular-nums">
              <span class="text-neutral-900">{{ formatDate(p.punch_date) }}</span>
              <span class="ml-1.5 font-medium text-neutral-900">{{ p.punch_time?.slice(0, 5) }}</span>
            </td>
            <td class="tabular-nums text-neutral-700">{{ p.device_pin }}</td>
            <td>
              <span v-if="p.employee_name" class="whitespace-nowrap font-medium text-neutral-900">{{ p.employee_name }}</span>
              <span v-else class="text-neutral-400">—</span>
              <span v-if="p.employee_matricule" class="block text-xs text-neutral-500">{{ p.employee_matricule }}</span>
            </td>
            <td class="whitespace-nowrap text-neutral-700">
              {{ p.device_name || "—" }}
              <span class="block text-xs text-neutral-500">{{ t(`admin.attendance.devices.source.${p.source}`) }}</span>
            </td>
            <td class="text-neutral-700">{{ stateLabel(p.punch_state) }}</td>
            <td>
              <span class="badge" :class="STATUS_BADGE[p.status]">{{ t(`admin.attendance.devices.status.${p.status}`) }}</span>
              <span v-if="p.status_reason" class="mt-0.5 block text-xs text-neutral-500">{{ p.status_reason }}</span>
            </td>
            <td class="text-right">
              <button
                v-if="p.status === 'unmatched'"
                type="button"
                class="btn-outline btn-sm"
                @click="openMap(p.device_pin)"
              >
                <Link2 class="h-3.5 w-3.5" aria-hidden="true" />
                {{ t("admin.attendance.devices.map.action") }}
              </button>
            </td>
          </tr>
        </tbody>
      </ListingTableShell>
    </template>

    <!-- Pointeuses -->
    <template v-else>
      <section class="panel mb-4 p-4">
        <h2 class="text-sm font-semibold text-neutral-900">{{ t("admin.attendance.devices.setup.title") }}</h2>
        <p class="mt-1 text-sm text-neutral-600">{{ t("admin.attendance.devices.setup.intro") }}</p>
        <dl class="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt class="text-xs text-neutral-500">{{ t("admin.attendance.devices.setup.server") }}</dt>
            <dd class="font-mono text-neutral-900">{{ server.host }}</dd>
          </div>
          <div>
            <dt class="text-xs text-neutral-500">{{ t("admin.attendance.devices.setup.port") }}</dt>
            <dd class="font-mono text-neutral-900">{{ server.port }}</dd>
          </div>
          <div>
            <dt class="text-xs text-neutral-500">{{ t("admin.attendance.devices.setup.https") }}</dt>
            <dd class="text-neutral-900">{{ server.https ? t("common.yes") : t("common.no") }}</dd>
          </div>
        </dl>
        <p class="mt-3 text-xs text-neutral-500">{{ t("admin.attendance.devices.setup.steps") }}</p>
      </section>

      <section class="panel listing-shell overflow-hidden">
        <header class="listing-shell__header flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
          <h2 class="text-sm font-semibold text-neutral-900">
            {{ t("admin.attendance.devices.listTitle") }}
            <span class="ml-1 font-normal tabular-nums text-neutral-500">{{ devices.length }}</span>
          </h2>
        </header>
        <div class="overflow-x-auto">
          <table v-responsive-table-cards class="data-table">
            <thead>
              <tr>
                <th>{{ t("admin.attendance.devices.col.name") }}</th>
                <th>{{ t("admin.attendance.devices.col.serial") }}</th>
                <th>{{ t("admin.attendance.devices.col.site") }}</th>
                <th>{{ t("admin.attendance.devices.col.timezone") }}</th>
                <th>{{ t("admin.attendance.devices.col.lastSeen") }}</th>
                <th class="w-28">{{ t("admin.attendance.devices.col.unmatched") }}</th>
                <th class="w-24">{{ t("common.status") }}</th>
                <th class="w-20 text-right">{{ t("common.actions") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="devicesLoading && !devices.length">
                <td colspan="8" class="!py-12 text-center text-neutral-500">{{ t("common.loading") }}</td>
              </tr>
              <tr v-else-if="!devices.length">
                <td colspan="8" class="!py-12 text-center text-neutral-500">{{ t("admin.attendance.devices.empty") }}</td>
              </tr>
              <tr v-for="d in devices" v-else :key="d.id">
                <td>
                  <span class="font-medium text-neutral-900">{{ d.name }}</span>
                  <span v-if="d.model" class="block text-xs text-neutral-500">{{ d.model }}</span>
                </td>
                <td class="font-mono text-xs text-neutral-700">{{ d.serial_number }}</td>
                <td class="text-neutral-700">{{ d.site_name || "—" }}</td>
                <td class="text-neutral-700">{{ d.effective_timezone }}</td>
                <td>
                  <span class="inline-flex items-center gap-1.5 text-neutral-700">
                    <span
                      class="h-2 w-2 shrink-0 rounded-full"
                      :class="d.is_online ? 'bg-success-600' : 'bg-neutral-300'"
                      aria-hidden="true"
                    />
                    {{ d.last_seen_at ? formatDateTime(d.last_seen_at) : t("admin.attendance.devices.neverSeen") }}
                  </span>
                  <span v-if="d.last_ip" class="block text-xs text-neutral-500">{{ d.last_ip }}</span>
                </td>
                <td class="tabular-nums">
                  <button
                    v-if="d.unmatched_count"
                    type="button"
                    class="text-warning-700 underline-offset-2 hover:underline"
                    @click="showUnmatched(d)"
                  >
                    {{ d.unmatched_count }}
                  </button>
                  <span v-else class="text-neutral-400">0</span>
                </td>
                <td>
                  <span class="badge" :class="d.is_active ? 'bg-success-50 text-success-700' : 'bg-neutral-100 text-neutral-600'">
                    {{ d.is_active ? t("common.active") : t("common.inactive") }}
                  </span>
                </td>
                <td class="text-right" @click.stop>
                  <TableRowMenu
                    :open="openMenuId === d.id"
                    :aria-label="t('admin.org.actionsAria')"
                    @toggle="openMenuId = openMenuId === d.id ? null : d.id"
                    @close="openMenuId = null"
                  >
                    <button type="button" role="menuitem" class="menu-item" @click="openDevice(d)">
                      {{ t("common.edit") }}
                    </button>
                    <button type="button" role="menuitem" class="menu-item" @click="toggleActive(d)">
                      {{ d.is_active ? t("admin.attendance.devices.deactivate") : t("admin.attendance.devices.activate") }}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      class="menu-item text-error-600 hover:bg-error-50 hover:text-error-700"
                      @click="askDelete(d)"
                    >
                      {{ t("common.delete") }}
                    </button>
                  </TableRowMenu>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <DeviceFormModal v-model="deviceModalOpen" :device="editedDevice" :sites="sites" @saved="onDeviceSaved" />
    <PunchImportModal v-model="importOpen" :devices="devices" @imported="onImported" />
    <MapPinModal v-model="mapOpen" :pin="mapPinValue" @mapped="onMapped" />
    <ConfirmDialog
      v-model="deleteOpen"
      :title="t('admin.attendance.devices.deleteTitle')"
      :message="t('admin.attendance.devices.deleteMessage', { name: deleteTarget?.name ?? '' })"
      :confirm-text="t('common.delete')"
      :cancel-text="t('common.cancel')"
      :loading-text="t('common.deleting')"
      variant="danger"
      :busy="deleting"
      :close-on-backdrop="!deleting"
      @confirm="confirmDelete"
      @cancel="deleteOpen = false"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { Link2, Plus, RefreshCw, RotateCcw, Upload, X } from "lucide-vue-next";
import PageHero from "../../components/common/PageHero.vue";
import SummaryBand from "../../components/common/SummaryBand.vue";
import CollapsibleFilters from "../../components/common/CollapsibleFilters.vue";
import TableRowMenu from "../../components/common/TableRowMenu.vue";
import ConfirmDialog from "../../components/common/ConfirmDialog.vue";
import ListingTableShell from "../../components/leave-management/ListingTableShell.vue";
import DeviceFormModal from "./components/DeviceFormModal.vue";
import PunchImportModal from "./components/PunchImportModal.vue";
import MapPinModal from "./components/MapPinModal.vue";
import { useI18n } from "../../i18n/index.js";
import { sitesApiService } from "../organization/services/sites.api.service.js";
import {
  admsServerAddress,
  apiErrorMessage,
  attendanceDevicesApiService,
} from "./services/attendanceDevices.api.service.js";

const { t, locale } = useI18n();

const STATUSES = ["applied", "unmatched", "rejected", "ignored", "pending"];
const STATUS_BADGE = {
  applied: "badge-success",
  unmatched: "badge-warning",
  rejected: "badge-error",
  ignored: "bg-neutral-100 text-neutral-600",
  pending: "bg-neutral-100 text-neutral-600",
};

const server = admsServerAddress();
const activeTab = ref("punches");
const error = ref("");
const notice = ref("");

/* ---------- Pointeuses ---------- */
const devices = ref([]);
const devicesLoading = ref(false);
const sites = ref([]);
const openMenuId = ref(null);
const deviceModalOpen = ref(false);
const editedDevice = ref(null);
const deleteOpen = ref(false);
const deleteTarget = ref(null);
const deleting = ref(false);

async function loadDevices() {
  devicesLoading.value = true;
  try {
    devices.value = await attendanceDevicesApiService.fetchAll();
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.loadError"));
  } finally {
    devicesLoading.value = false;
  }
}

async function loadSites() {
  try {
    sites.value = await sitesApiService.fetchAll();
  } catch {
    sites.value = [];
  }
}

function openDevice(device) {
  openMenuId.value = null;
  editedDevice.value = device;
  deviceModalOpen.value = true;
}

function onDeviceSaved(saved) {
  notice.value = t("admin.attendance.devices.saved", { name: saved?.name ?? "" });
  loadDevices();
}

async function toggleActive(device) {
  openMenuId.value = null;
  error.value = "";
  try {
    await attendanceDevicesApiService.update(device.id, { is_active: !device.is_active });
    await loadDevices();
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.saveError"));
  }
}

function askDelete(device) {
  openMenuId.value = null;
  deleteTarget.value = device;
  deleteOpen.value = true;
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  deleting.value = true;
  try {
    await attendanceDevicesApiService.remove(deleteTarget.value.id);
    deleteOpen.value = false;
    await loadDevices();
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.deleteError"));
    deleteOpen.value = false;
  } finally {
    deleting.value = false;
  }
}

function showUnmatched(device) {
  filters.status = "unmatched";
  filters.device_id = device.id;
  activeTab.value = "punches";
}

/* ---------- Journal des pointages ---------- */
const punches = ref([]);
const punchesLoading = ref(false);
const punchesLoaded = ref(false);
const punchMeta = reactive({ total: 0, from: 0, to: 0, current_page: 1, last_page: 1, counts: {} });
const pageSize = ref(25);
const search = ref("");
const filters = reactive({ status: "", device_id: "", from: "", to: "" });
const reprocessing = ref(false);
let requestSeq = 0;

const hasFilters = computed(() => Object.values(filters).some((v) => v !== "" && v !== null));

async function loadPunches(page = 1) {
  const seq = ++requestSeq;
  punchesLoading.value = true;
  try {
    const { rows, meta } = await attendanceDevicesApiService.fetchPunches({
      ...filters,
      search: search.value.trim(),
      page,
      per_page: pageSize.value,
    });
    if (seq !== requestSeq) return;
    punches.value = rows;
    Object.assign(punchMeta, {
      total: meta.total ?? rows.length,
      from: meta.from ?? 0,
      to: meta.to ?? 0,
      current_page: meta.current_page ?? page,
      last_page: meta.last_page ?? 1,
      counts: meta.counts ?? {},
    });
    punchesLoaded.value = true;
  } catch (err) {
    if (seq === requestSeq) error.value = apiErrorMessage(err, t("admin.attendance.devices.loadError"));
  } finally {
    if (seq === requestSeq) punchesLoading.value = false;
  }
}

function resetFilters() {
  Object.assign(filters, { status: "", device_id: "", from: "", to: "" });
}

let searchTimer = null;
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadPunches(1), 300);
});
watch([filters, pageSize], () => loadPunches(1), { deep: true });

const summaryItems = computed(() => {
  const c = punchMeta.counts || {};
  return [
    { key: "applied", label: t("admin.attendance.devices.status.applied"), value: c.applied ?? 0, dot: "bg-success-600" },
    { key: "unmatched", label: t("admin.attendance.devices.status.unmatched"), value: c.unmatched ?? 0, dot: "bg-warning-600" },
    { key: "rejected", label: t("admin.attendance.devices.status.rejected"), value: c.rejected ?? 0, dot: "bg-error-600" },
    { key: "ignored", label: t("admin.attendance.devices.status.ignored"), value: c.ignored ?? 0, dot: "bg-neutral-400" },
  ];
});

async function reprocess() {
  reprocessing.value = true;
  error.value = "";
  try {
    const r = await attendanceDevicesApiService.reprocess();
    notice.value = t("admin.attendance.devices.reprocessed", {
      applied: r?.applied ?? 0,
      unmatched: r?.unmatched ?? 0,
      rejected: r?.rejected ?? 0,
    });
    await Promise.all([loadPunches(punchMeta.current_page), loadDevices()]);
  } catch (err) {
    error.value = apiErrorMessage(err, t("admin.attendance.devices.reprocessError"));
  } finally {
    reprocessing.value = false;
  }
}

/* ---------- Import, association de badge ---------- */
const importOpen = ref(false);
const mapOpen = ref(false);
const mapPinValue = ref("");

function onImported() {
  activeTab.value = "punches";
  loadPunches(1);
  loadDevices();
}

function openMap(pin) {
  mapPinValue.value = String(pin);
  mapOpen.value = true;
}

function onMapped(result) {
  notice.value = t("admin.attendance.devices.map.done", { pin: mapPinValue.value, applied: result?.applied ?? 0 });
  loadPunches(punchMeta.current_page);
  loadDevices();
}

/* ---------- Affichage ---------- */
const tabs = computed(() => {
  const unmatched = punchMeta.counts?.unmatched ?? 0;
  return [
    { id: "punches", label: t("admin.attendance.devices.tabPunches"), count: unmatched, alert: unmatched > 0 },
    { id: "devices", label: t("admin.attendance.devices.tabDevices"), count: devices.value.length, alert: false },
  ];
});

const STATE_KEYS = ["checkIn", "checkOut", "breakOut", "breakIn", "overtimeIn", "overtimeOut"];
function stateLabel(state) {
  const key = STATE_KEYS[state];
  return key ? t(`admin.attendance.devices.state.${key}`) : "—";
}

const dateLocale = computed(() => (locale.value === "en" ? "en-GB" : "fr-FR"));
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString(dateLocale.value, { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatDateTime(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString(dateLocale.value, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function closeMenus() {
  openMenuId.value = null;
}

onMounted(() => {
  loadDevices();
  loadSites();
  loadPunches(1);
  document.addEventListener("click", closeMenus);
});

onUnmounted(() => {
  clearTimeout(searchTimer);
  document.removeEventListener("click", closeMenus);
});
</script>
