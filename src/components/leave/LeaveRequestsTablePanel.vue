<template>
  <section class="panel listing-shell overflow-hidden" @click="handleRootClick">
    <header class="listing-shell__header flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
      <h2 class="text-sm font-semibold text-neutral-900">
        {{ t("admin.leave.listTitle") }}
        <span v-if="!loading" class="ml-1 font-normal tabular-nums text-neutral-500">{{ total }}</span>
      </h2>
      <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <div class="relative w-full sm:w-64">
          <label class="sr-only" for="leave-requests-search">{{ t("common.search") }}</label>
          <Search
            class="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            id="leave-requests-search"
            :value="searchQuery"
            type="search"
            :placeholder="t('common.search')"
            class="input-base pl-8"
            @input="$emit('update:searchQuery', $event.target.value)"
          />
        </div>
        <button type="button" class="btn-primary w-full sm:w-auto" @click="$emit('add')">
          <Plus class="h-4 w-4" aria-hidden="true" />
          {{ t("admin.leave.add") }}
        </button>
      </div>
    </header>

    <div class="overflow-x-auto">
      <table v-responsive-table-cards class="data-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" scope="col" :class="col.thClass">
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td :colspan="columns.length" class="!py-12 text-center text-neutral-500">
              {{ t("common.loading") }}
            </td>
          </tr>
          <tr v-else-if="rows.length === 0">
            <td :colspan="columns.length" class="!py-12 text-center">
              <p class="font-medium text-neutral-700">{{ t("admin.leave.emptyTitle") }}</p>
              <p class="mt-1 text-neutral-500">{{ t("admin.leave.emptyHint") }}</p>
            </td>
          </tr>
          <template v-else>
            <tr v-for="row in rows" :key="row.id">
              <td>
                <div class="flex items-center gap-2.5">
                  <EmployeeAvatar
                    :name="row.employee"
                    :avatar-url="row.employeeAvatarUrl"
                    size-class="h-8 w-8 text-xs"
                  />
                  <div class="min-w-0">
                    <p class="truncate font-medium text-neutral-900">{{ row.employee }}</p>
                    <p class="text-xs tabular-nums text-neutral-500">{{ row.employeeCode }}</p>
                  </div>
                </div>
              </td>
              <td>{{ row.leaveType }}</td>
              <td class="whitespace-nowrap tabular-nums">
                {{ formatDay(row.from) }}
                <span class="mx-1 text-neutral-400">→</span>
                {{ formatDay(row.to) }}
                <span class="sr-only">{{ t("admin.leave.dateTo") }}</span>
              </td>
              <td>
                <span class="badge" :class="statusClass(row.statusValue)">{{ row.status }}</span>
              </td>
              <td class="text-neutral-500">
                {{ row.document ? t("common.view") : t("common.notApplicable") }}
              </td>
              <td class="text-right">
                <TableRowMenu
                  :open="menuOpenFor === row.id"
                  :aria-label="t('admin.leave.actionsFor', { name: row.employee })"
                  @toggle="toggleMenu(row.id)"
                  @close="menuOpenFor = null"
                >
                  <button
                    v-if="row.statusValue === 'pending'"
                    type="button"
                    role="menuitem"
                    class="menu-item"
                    @click="onApprove(row)"
                  >
                    <Check class="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    {{ t("admin.leave.approve") }}
                  </button>
                  <button
                    v-if="row.statusValue === 'pending'"
                    type="button"
                    role="menuitem"
                    class="menu-item"
                    @click="onReject(row)"
                  >
                    <X class="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    {{ t("admin.leave.reject") }}
                  </button>
                  <button type="button" role="menuitem" class="menu-item" @click="menuOpenFor = null">
                    {{ t("admin.leave.close") }}
                  </button>
                </TableRowMenu>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <div
      class="listing-shell__footer flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-2.5 text-[13px] text-neutral-600"
    >
      <div class="flex items-center gap-3">
        <label class="flex items-center gap-2 max-sm:hidden">
          <span>{{ t("admin.attendance.showEntries") }}</span>
          <select
            :value="pageSize"
            class="input-base h-8 w-auto py-0 pr-8 text-[13px]"
            @change="$emit('update:pageSize', Number($event.target.value))"
          >
            <option v-for="n in pageSizeOptions" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <span class="tabular-nums">{{ t("common.showingEntries", { from: rangeFrom, to: rangeTo, total }) }}</span>
      </div>
      <nav class="flex flex-wrap items-center gap-1" aria-label="Pagination">
        <button
          type="button"
          class="btn-outline btn-sm w-8 px-0"
          :disabled="currentPage <= 1"
          :aria-label="t('common.previous')"
          @click="$emit('update:currentPage', currentPage - 1)"
        >
          <ChevronLeft class="h-4 w-4" aria-hidden="true" />
        </button>
        <template v-for="(item, idx) in visiblePages" :key="idx">
          <span v-if="item === 'ellipsis'" class="px-1 text-neutral-400">…</span>
          <button
            v-else
            type="button"
            class="btn-sm min-w-[2rem] rounded-md px-2 tabular-nums transition-colors"
            :class="
              item === currentPage
                ? 'bg-neutral-100 font-semibold text-neutral-900'
                : 'text-neutral-600 hover:bg-neutral-100'
            "
            :aria-current="item === currentPage ? 'page' : undefined"
            @click="$emit('update:currentPage', item)"
          >
            {{ item }}
          </button>
        </template>
        <button
          type="button"
          class="btn-outline btn-sm w-8 px-0"
          :disabled="currentPage >= pageCount"
          :aria-label="t('common.next')"
          @click="$emit('update:currentPage', currentPage + 1)"
        >
          <ChevronRight class="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from "vue";
import { format } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import { getVisiblePages } from "../../composables/useLeaveRequestsTable.js";
import { useI18n } from "../../i18n/index.js";
import { Check, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-vue-next";
import EmployeeAvatar from "../common/EmployeeAvatar.vue";
import TableRowMenu from "../common/TableRowMenu.vue";
import { catalogStatusClass } from "../../stores/entityStatusCatalog.store.js";

const { t, locale, bcp47 } = useI18n();

const emit = defineEmits([
  "add",
  "approve",
  "reject",
  "update:currentPage",
  "update:pageSize",
  "update:searchQuery",
]);

const props = defineProps({
  rows: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  total: { type: Number, required: true },
  currentPage: { type: Number, required: true },
  pageCount: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  searchQuery: { type: String, default: "" },
  rangeFrom: { type: Number, default: 0 },
  rangeTo: { type: Number, default: 0 },
  pageSizeOptions: {
    type: Array,
    default: () => [10, 25, 50, 100],
  },
});

const menuOpenFor = ref(null);

const columns = computed(() => {
  void locale.value;
  return [
    { key: "employee", label: t("admin.leave.col.employee") },
    { key: "leaveType", label: t("admin.leave.col.leaveType") },
    { key: "dates", label: t("admin.leave.col.dates") },
    { key: "status", label: t("admin.leave.col.status") },
    { key: "document", label: t("admin.leave.col.document") },
    { key: "actions", label: t("common.actions"), thClass: "text-right" },
  ];
});

const visiblePages = computed(() =>
  getVisiblePages(props.currentPage, props.pageCount),
);

function formatDay(iso) {
  try {
    const dateLocale = bcp47.value.startsWith("fr") ? fr : enUS;
    return format(new Date(iso + "T12:00:00"), "dd MMM yyyy", { locale: dateLocale });
  } catch {
    return iso;
  }
}

function statusClass(statusValue) {
  return catalogStatusClass("leave_requests", statusValue);
}

function toggleMenu(id) {
  menuOpenFor.value = menuOpenFor.value === id ? null : id;
}

function handleRootClick() {
  menuOpenFor.value = null;
}

function onApprove(row) {
  menuOpenFor.value = null;
  emit("approve", row);
}

function onReject(row) {
  menuOpenFor.value = null;
  emit("reject", row);
}
</script>
