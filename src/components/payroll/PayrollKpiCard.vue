<template>
  <div class="panel min-w-0 px-4 py-3">
    <div class="flex items-center justify-between gap-2">
      <p class="truncate text-xs font-medium text-neutral-500">{{ label }}</p>
      <span
        v-if="$slots.icon"
        class="shrink-0 text-neutral-400 [&_svg]:h-4 [&_svg]:w-4"
        aria-hidden="true"
      >
        <slot name="icon" />
      </span>
    </div>
    <p class="mt-0.5 truncate text-xl font-semibold tabular-nums" :class="valueClass">{{ value }}</p>
    <p v-if="sublabel" class="truncate text-2xs text-neutral-500" :title="sublabel">{{ sublabel }}</p>
  </div>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  sublabel: { type: String, default: "" },
  valueClass: { type: String, default: "text-neutral-900" },
  /** Conservé pour compatibilité : l'icône est désormais neutre. */
  iconClass: { type: String, default: "" },
});
</script>
