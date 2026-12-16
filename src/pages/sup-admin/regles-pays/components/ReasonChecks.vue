<template>
  <div class="flex flex-wrap gap-x-5 gap-y-1">
    <label v-for="(label, reason) in REASONS" :key="reason" class="flex items-center gap-2">
      <input type="checkbox" class="rounded border-neutral-300" :checked="modelValue.includes(reason)" @change="toggle(reason, $event.target.checked)" />
      {{ label }}
    </label>
  </div>
</template>

<script setup>
/** Motifs de rupture (FinalSettlement::REASONS). */
const REASONS = {
  dismissal: "Licenciement",
  resignation: "Démission",
  mutual_agreement: "Rupture d’un commun accord",
  end_of_contract: "Fin de contrat",
  retirement: "Retraite",
  death: "Décès",
};
const props = defineProps({ modelValue: { type: Array, default: () => [] } });
const emit = defineEmits(["update:modelValue"]);

function toggle(reason, on) {
  const rest = props.modelValue.filter((r) => r !== reason);
  emit("update:modelValue", on ? [...rest, reason] : rest);
}
</script>
