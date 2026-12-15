<template>
  <div class="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-5">
    <div class="min-w-0">
      <nav
        v-if="breadcrumbs.length"
        class="mb-1 flex flex-wrap items-center gap-1 text-xs text-neutral-500 max-sm:hidden"
        :aria-label="t('common.breadcrumb')"
      >
        <RouterLink :to="homeTo" class="transition-colors hover:text-neutral-800">{{ t("common.home") }}</RouterLink>
        <template v-for="(crumb, idx) in breadcrumbs" :key="idx">
          <ChevronRight class="h-3 w-3 text-neutral-400" aria-hidden="true" />
          <RouterLink
            v-if="crumb.to && idx < breadcrumbs.length - 1"
            :to="crumb.to"
            class="transition-colors hover:text-neutral-800"
          >
            {{ crumb.label }}
          </RouterLink>
          <span v-else class="text-neutral-700">{{ crumb.label }}</span>
        </template>
      </nav>
      <!-- Sur téléphone, la barre du haut affiche déjà le titre de la route -->
      <h1 class="text-xl font-semibold tracking-tight text-neutral-900" :class="{ 'max-sm:sr-only': hasAppBarTitle }">{{ title }}</h1>
      <p v-if="subtitle" class="mt-0.5 text-sm text-neutral-500">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="page-hero-actions flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { ChevronRight } from "lucide-vue-next";
import { useI18n } from "../../i18n/index.js";

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  /** Array of `{ label, to? }`. The last item is rendered as plain text. */
  breadcrumbs: {
    type: Array,
    default: () => [],
  },
  homeTo: { type: [String, Object], default: "/" },
});

const { t } = useI18n();
const route = useRoute();
const hasAppBarTitle = computed(() => Boolean(route.meta?.titleKey));
</script>
