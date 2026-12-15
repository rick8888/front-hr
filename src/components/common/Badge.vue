<template>
  <span :class="variantClass">
    <span v-if="dot" class="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
    <span v-if="icon" aria-hidden="true">{{ icon }}</span>
    <slot />
  </span>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  variant: {
    type: String,
    default: "neutral",
    validator: (v) => ["neutral", "primary", "success", "warning", "error", "info"].includes(v),
  },
  /** Pastille de couleur devant le libellé (statuts). */
  dot: Boolean,
  icon: String,
});

const variantClass = computed(
  () =>
    ({
      neutral: "badge-neutral",
      primary: "badge-primary",
      info: "badge-primary",
      success: "badge-success",
      warning: "badge-warning",
      error: "badge-error",
    })[props.variant]
);
</script>
