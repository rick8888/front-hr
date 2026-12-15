<template>
  <button :type="type" :class="[variantClass, sizeClass]" :disabled="disabled || loading">
    <span
      v-if="loading"
      class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden="true"
    />
    <span v-else-if="icon" aria-hidden="true">{{ icon }}</span>
    <slot />
  </button>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  variant: {
    type: String,
    default: "primary",
    validator: (v) => ["primary", "secondary", "outline", "ghost", "danger"].includes(v),
  },
  size: {
    type: String,
    default: "md",
    validator: (v) => ["sm", "md", "lg"].includes(v),
  },
  type: { type: String, default: "button" },
  disabled: Boolean,
  loading: Boolean,
  icon: String,
});

const variantClass = computed(
  () =>
    ({
      primary: "btn-primary",
      secondary: "btn-secondary",
      outline: "btn-outline",
      ghost: "btn-ghost",
      danger: "btn-danger",
    })[props.variant]
);

const sizeClass = computed(() => ({ sm: "btn-sm", md: "", lg: "h-10 px-4" })[props.size]);
</script>
