<template>
  <!-- Sur téléphone, les filtres sont repliés derrière un bouton ; dès sm ils restent affichés. -->
  <div>
    <button
      type="button"
      class="btn-outline mb-3 w-full justify-between sm:hidden"
      :aria-expanded="open"
      :aria-controls="contentId"
      @click="open = !open"
    >
      <span class="inline-flex items-center gap-2">
        <SlidersHorizontal class="h-4 w-4" aria-hidden="true" />
        {{ label || t("common.filters") }}
      </span>
      <ChevronDown class="h-4 w-4 transition-transform" :class="{ 'rotate-180': open }" aria-hidden="true" />
    </button>
    <div :id="contentId" :class="{ 'max-sm:hidden': !open }">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { ref, useId } from "vue";
import { ChevronDown, SlidersHorizontal } from "lucide-vue-next";
import { useI18n } from "../../i18n/index.js";

defineProps({
  label: { type: String, default: "" },
});

const { t } = useI18n();
const open = ref(false);
const contentId = useId();
</script>
