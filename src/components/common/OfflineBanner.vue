<template>
  <div
    v-if="visible"
    role="status"
    class="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900 shadow-sm sm:text-sm"
  >
    <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l18 18M8.5 16.5a5 5 0 017 0M5 13a10 10 0 015.2-2.8M19 13a10 10 0 00-2.4-1.7M12 20h.01" />
    </svg>
    <span>
      {{
        offlineState.staleSince
          ? t("offline.staleData", { date: formatDate(offlineState.staleSince) })
          : t("offline.noNetwork")
      }}
    </span>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "../../i18n/index.js";
import { offlineState } from "../../services/offline/offlineState.js";

const { t, bcp47 } = useI18n();

const visible = computed(() => !offlineState.online || offlineState.staleSince !== null);

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(bcp47?.value || "fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
</script>
