<template>
  <div
    class="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-2.5 text-[13px] text-neutral-600"
  >
    <div class="flex items-center gap-3">
      <label v-if="pageSizes.length" class="flex items-center gap-2">
        <span>{{ t("common.show") }}</span>
        <select
          class="input-base h-8 w-auto py-0 pr-8 text-[13px]"
          :value="pageSize"
          @change="onPageSizeChange"
        >
          <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
      <span class="tabular-nums">{{ t("common.rangeOf", { start: rangeStart, end: rangeEnd, total }) }}</span>
    </div>

    <div class="flex items-center gap-1">
      <span class="mr-2 tabular-nums">{{ t("common.pageOf", { current: page, total: totalPages }) }}</span>
      <button
        type="button"
        class="btn-outline btn-sm w-8 px-0"
        :disabled="page <= 1"
        :aria-label="t('common.previous')"
        @click="$emit('update:page', page - 1)"
      >
        <ChevronLeft class="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="btn-outline btn-sm w-8 px-0"
        :disabled="page >= totalPages"
        :aria-label="t('common.next')"
        @click="$emit('update:page', page + 1)"
      >
        <ChevronRight class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
import { useI18n } from "../../i18n/index.js";

/**
 * Pied de tableau : taille de page, plage affichée, navigation.
 * v-model:page et v-model:page-size ; le parent garde la logique de découpage.
 */
const props = defineProps({
  page: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  total: { type: Number, required: true },
  pageSizes: { type: Array, default: () => [10, 25, 50] },
});

const emit = defineEmits(["update:page", "update:pageSize"]);
const { t } = useI18n();

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const rangeStart = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1));
const rangeEnd = computed(() => Math.min(props.page * props.pageSize, props.total));

function onPageSizeChange(event) {
  emit("update:pageSize", Number(event.target.value));
  emit("update:page", 1);
}
</script>
