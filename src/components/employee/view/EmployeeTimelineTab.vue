<template>
  <Card :title="t('admin.employees.view.timelineTitle')">
    <template #header-right>
      <div class="inline-flex flex-wrap rounded-lg border border-neutral-200 overflow-hidden text-xs">
        <button
          v-for="f in timelineFilters"
          :key="f.id"
          type="button"
          class="px-3 py-1.5 font-medium transition-colors"
          :class="
            timelineFilter === f.id
              ? 'bg-secondary-500 text-white'
              : 'text-secondary-600 hover:bg-secondary-50'
          "
          @click="timelineFilter = f.id"
        >
          {{ f.label }}
        </button>
      </div>
    </template>

    <div
      v-if="loading"
      class="relative border-l border-neutral-200 ml-3 space-y-5"
      aria-busy="true"
    >
      <div v-for="i in 4" :key="'tl-sk-' + i" class="ml-6 space-y-2">
        <Skeleton box-class="h-4 w-48" />
        <Skeleton box-class="h-3 w-24" />
        <Skeleton box-class="h-3 w-64" />
      </div>
    </div>
    <EmptyState
      v-else-if="filteredTimelineTotal === 0"
      :message="t('admin.employees.view.emptyTimeline')"
    >
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
    </EmptyState>
    <template v-else>
      <ol class="relative border-l border-neutral-200 ml-3 space-y-5">
        <li
          v-for="(ev, i) in paginatedTimeline"
          :key="ev.id ?? i"
          class="ml-6"
        >
          <span
            class="absolute -left-1.5 w-3 h-3 rounded-full bg-secondary-500 border-2 border-white"
          ></span>
          <div class="text-sm font-medium text-neutral-800">{{ ev.title }}</div>
          <div class="text-xs text-neutral-500">{{ ev.date }}</div>
          <p v-if="ev.description" class="text-sm text-neutral-600 mt-1">
            {{ ev.description }}
          </p>
        </li>
      </ol>

      <div
        v-if="timelinePageCount > 1"
        class="mt-5 flex flex-col gap-3 border-t border-neutral-100 pt-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-neutral-500">
          {{ t("common.showingEntries", {
            from: timelineRange.from,
            to: timelineRange.to,
            total: filteredTimelineTotal,
          }) }}
        </p>
        <nav
          class="flex flex-wrap items-center justify-end gap-2"
          :aria-label="t('admin.employees.view.timelinePagination')"
        >
          <button
            type="button"
            class="inline-flex items-center rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-200 disabled:pointer-events-none disabled:opacity-40"
            :disabled="timelinePage <= 1"
            @click="timelinePage = timelinePage - 1"
          >
            {{ t("common.previous") }}
          </button>
          <template v-for="(item, idx) in timelineVisiblePages" :key="idx">
            <span
              v-if="item === 'ellipsis'"
              class="px-1 text-xs text-neutral-400"
            >...</span>
            <button
              v-else
              type="button"
              class="inline-flex h-8 min-w-[2rem] items-center justify-center rounded-md text-xs font-medium transition-colors"
              :class="
                item === timelinePage
                  ? 'bg-secondary-500 text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-100'
              "
              @click="timelinePage = item"
            >
              {{ item }}
            </button>
          </template>
          <button
            type="button"
            class="inline-flex items-center rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-200 disabled:pointer-events-none disabled:opacity-40"
            :disabled="timelinePage >= timelinePageCount"
            @click="timelinePage = timelinePage + 1"
          >
            {{ t("common.next") }}
          </button>
        </nav>
      </div>
    </template>
  </Card>
</template>

<script setup>
/** Onglet « Historique » de la fiche salarié : filtres par catégorie et pagination. */
import { computed, ref, watch } from "vue";
import Skeleton from "../../common/Skeleton.vue";
import { getVisiblePages } from "../../../composables/useLeaveRequestsTable.js";
import { useI18n } from "../../../i18n/index.js";
import { Card, EmptyState } from "./primitives.js";

const props = defineProps({
  events: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
});

const { t, locale } = useI18n();
const timelineFilter = ref("all");

const timelineFilters = computed(() => {
  void locale.value;
  return [
    { id: "all", label: t("admin.employees.view.filter.all") },
    { id: "status", label: t("admin.employees.view.filter.status") },
    { id: "probation", label: t("admin.employees.view.filter.probation") },
    { id: "onboarding", label: t("admin.employees.view.filter.onboarding") },
    { id: "performance", label: t("admin.employees.view.filter.performance") },
    { id: "training", label: t("admin.employees.view.filter.training") },
    { id: "equipment", label: t("admin.employees.view.filter.equipment") },
    { id: "payroll", label: t("admin.employees.view.filter.payroll") },
    { id: "offboarding", label: t("admin.employees.view.filter.offboarding") },
    { id: "changes", label: t("admin.employees.view.filter.changes") },
  ];
});

const timelinePage = ref(1);
const timelinePageSize = 5;

const filteredTimeline = computed(() => {
  const events = props.events || [];
  if (timelineFilter.value === "all") return events;
  return events.filter((e) => e.category === timelineFilter.value);
});

const filteredTimelineTotal = computed(() => filteredTimeline.value.length);

const timelinePageCount = computed(() =>
  Math.max(1, Math.ceil(filteredTimelineTotal.value / timelinePageSize))
);

const paginatedTimeline = computed(() => {
  const current = Math.min(timelinePage.value, timelinePageCount.value);
  const start = (current - 1) * timelinePageSize;
  return filteredTimeline.value.slice(start, start + timelinePageSize);
});

const timelineRange = computed(() => {
  if (filteredTimelineTotal.value === 0) return { from: 0, to: 0 };
  const current = Math.min(timelinePage.value, timelinePageCount.value);
  return {
    from: (current - 1) * timelinePageSize + 1,
    to: Math.min(current * timelinePageSize, filteredTimelineTotal.value),
  };
});

const timelineVisiblePages = computed(() =>
  getVisiblePages(timelinePage.value, timelinePageCount.value)
);

watch(timelineFilter, () => {
  timelinePage.value = 1;
});

watch(filteredTimelineTotal, (total) => {
  const max = Math.max(1, Math.ceil(total / timelinePageSize));
  if (timelinePage.value > max) timelinePage.value = max;
});
</script>
