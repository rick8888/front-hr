<template>
  <section class="panel listing-shell overflow-hidden" @click="$emit('dismiss')">
    <!-- En-tête : titre, effectif, recherche, action -->
    <header class="listing-shell__header flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
      <div v-if="title || subtitle" class="min-w-0">
        <h2 v-if="title" class="text-sm font-semibold text-neutral-900">
          {{ title }}
          <span v-if="count != null" class="ml-1 font-normal tabular-nums text-neutral-500">{{ count }}</span>
        </h2>
        <p v-if="subtitle" class="text-xs text-neutral-500">{{ subtitle }}</p>
      </div>

      <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto" :class="{ 'sm:ml-auto': !title && !subtitle }">
        <div class="relative w-full sm:w-64">
          <Search
            class="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            :id="searchId"
            :value="searchQuery"
            type="search"
            class="input-base pl-8"
            :placeholder="searchPlaceholder"
            :aria-label="searchPlaceholder"
            @input="$emit('update:searchQuery', $event.target.value)"
            @click.stop
          />
        </div>
        <button
          v-if="addButtonLabel"
          type="button"
          class="btn-primary w-full sm:w-auto"
          @click.stop="$emit('add')"
        >
          {{ addButtonLabel }}
        </button>
      </div>
    </header>

    <div class="overflow-x-auto">
      <table v-responsive-table-cards class="data-table">
        <slot />
      </table>
    </div>

    <!-- Pied : taille de page, plage, pages -->
    <div
      class="listing-shell__footer flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-2.5 text-[13px] text-neutral-600"
    >
      <div class="flex items-center gap-3">
        <label class="flex items-center gap-2 max-sm:hidden">
          <span>{{ t("common.show") }}</span>
          <select
            :value="pageSize"
            class="input-base h-8 w-auto py-0 pr-8 text-[13px]"
            :aria-label="t('common.rowsPerPage')"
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
          :aria-label="t('common.previousPage')"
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
          :aria-label="t('common.nextPage')"
          @click="$emit('update:currentPage', currentPage + 1)"
        >
          <ChevronRight class="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { ChevronLeft, ChevronRight, Search } from "lucide-vue-next";
import { getVisiblePages } from "../../composables/useLeaveRequestsTable.js";
import { useI18n } from "../../i18n/index.js";

const { t } = useI18n();

defineEmits([
  "add",
  "dismiss",
  "update:currentPage",
  "update:pageSize",
  "update:searchQuery",
]);

const props = defineProps({
  searchPlaceholder: { type: String, default: "Search" },
  addButtonLabel: { type: String, default: "+ Add" },
  total: { type: Number, required: true },
  rangeFrom: { type: Number, default: 0 },
  rangeTo: { type: Number, default: 0 },
  currentPage: { type: Number, required: true },
  pageCount: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  searchQuery: { type: String, default: "" },
  pageSizeOptions: {
    type: Array,
    default: () => [7, 10, 25, 50],
  },
  searchId: { type: String, default: "listing-search" },
  title: { type: String, default: "" },
  /** Facultatif : sous-titre sous le titre. */
  subtitle: { type: String, default: "" },
  /** Facultatif : effectif affiché à côté du titre. */
  count: { type: Number, default: null },
});

const visiblePages = computed(() =>
  getVisiblePages(props.currentPage, props.pageCount),
);
</script>
