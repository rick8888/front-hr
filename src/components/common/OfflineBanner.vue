<template>
  <div v-if="visible" class="sticky top-0 z-50 shadow-sm print:hidden">
    <div
      v-if="networkVisible"
      role="status"
      class="flex items-center justify-center gap-2 bg-warning-100 px-4 py-2 text-center text-xs font-medium text-warning-800 sm:text-sm"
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

    <div
      v-if="queueVisible"
      role="status"
      class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-primary-50 px-4 py-2 text-center text-xs text-primary-900 sm:text-sm"
    >
      <span v-if="offlineState.queuePending > 0">
        {{ t("offline.queue.pending", { n: offlineState.queuePending }) }}
      </span>
      <button
        v-if="offlineState.queuePending > 0 && offlineState.online"
        type="button"
        class="font-semibold underline disabled:opacity-60"
        :disabled="syncing"
        @click="sendNow"
      >
        {{ t("offline.queue.sendNow") }}
      </button>
      <button
        v-if="offlineState.queueFailed > 0"
        type="button"
        class="font-semibold text-error-700 underline"
        @click="toggleFailed"
      >
        {{ t("offline.queue.failed", { n: offlineState.queueFailed }) }}
      </button>
    </div>

    <ul v-if="showFailed && failedItems.length" class="divide-y divide-error-100 bg-error-50 px-4 py-2 text-xs text-error-800 sm:text-sm">
      <li v-for="item in failedItems" :key="item.id" class="flex flex-wrap items-center justify-between gap-2 py-1.5">
        <span>
          <strong>{{ item.label || item.kind }}</strong>
          — {{ formatDate(item.createdAt) }} : {{ item.error }}
        </span>
        <button type="button" class="font-semibold underline" @click="discard(item.id)">
          {{ t("offline.queue.discard") }}
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "../../i18n/index.js";
import { offlineState } from "../../services/offline/offlineState.js";
import { currentUser } from "../../services/offline/offlineCache.js";
import { discardAction, listActions } from "../../services/offline/offlineQueue.js";
import { syncNow } from "../../services/offline/offlineSync.js";

const { t, bcp47 } = useI18n();

const showFailed = ref(false);
const failedItems = ref([]);
const syncing = ref(false);

const networkVisible = computed(() => !offlineState.online || offlineState.staleSince !== null);
const queueVisible = computed(() => offlineState.queuePending > 0 || offlineState.queueFailed > 0);
const visible = computed(() => networkVisible.value || queueVisible.value);

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(bcp47?.value || "fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

async function loadFailed() {
  const user = currentUser();
  failedItems.value = user?.id
    ? (await listActions(user.id)).filter((a) => a.status === "failed")
    : [];
}

async function toggleFailed() {
  showFailed.value = !showFailed.value;
  if (showFailed.value) await loadFailed();
}

async function discard(id) {
  const user = currentUser();
  if (!user?.id) return;
  await discardAction(user.id, id);
  await loadFailed();
  if (!failedItems.value.length) showFailed.value = false;
}

async function sendNow() {
  syncing.value = true;
  try {
    await syncNow();
  } finally {
    syncing.value = false;
  }
}
</script>
