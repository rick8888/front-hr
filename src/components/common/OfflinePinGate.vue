<template>
  <div
    class="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-50 px-4"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="titleId"
  >
    <form class="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg ring-1 ring-neutral-200" @submit.prevent="submit">
      <div class="mb-4 flex justify-center">
        <span class="flex h-12 w-12 items-center justify-center rounded-full bg-success-50 text-success-700 ring-1 ring-success-200">
          <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </span>
      </div>

      <h1 :id="titleId" class="text-center text-xl font-semibold text-neutral-900 tracking-tight">
        {{ isSetup ? t("offline.pin.setupTitle") : t("offline.pin.unlockTitle") }}
      </h1>
      <p class="mt-1 text-center text-sm text-neutral-600">
        {{ isSetup ? t("offline.pin.setupHint", { min: PIN_MIN_LENGTH, max: PIN_MAX_LENGTH }) : t("offline.pin.unlockHint") }}
      </p>

      <label class="mt-5 block text-sm font-medium text-neutral-700" :for="pinId">
        {{ t("offline.pin.label") }}
      </label>
      <input
        :id="pinId"
        ref="pinInput"
        v-model="pin"
        type="password"
        inputmode="numeric"
        autocomplete="off"
        :maxlength="PIN_MAX_LENGTH"
        class="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-center text-xl tracking-[0.5em] focus:border-success-500 focus:outline-none focus:ring-2 focus:ring-success-200"
        :disabled="busy"
        @input="pin = pin.replace(/\D/g, '')"
      />

      <template v-if="isSetup">
        <label class="mt-3 block text-sm font-medium text-neutral-700" :for="confirmId">
          {{ t("offline.pin.confirmLabel") }}
        </label>
        <input
          :id="confirmId"
          v-model="confirm"
          type="password"
          inputmode="numeric"
          autocomplete="off"
          :maxlength="PIN_MAX_LENGTH"
          class="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-center text-xl tracking-[0.5em] focus:border-success-500 focus:outline-none focus:ring-2 focus:ring-success-200"
          :disabled="busy"
          @input="confirm = confirm.replace(/\D/g, '')"
        />
      </template>

      <p v-if="error" class="mt-3 text-sm text-error-600" role="alert">{{ error }}</p>

      <button
        type="submit"
        class="mt-5 w-full rounded-lg bg-success-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-success-700 disabled:opacity-60"
        :disabled="busy"
      >
        {{ isSetup ? t("offline.pin.create") : t("offline.pin.unlock") }}
      </button>

      <p v-if="pendingWarning" class="mt-4 text-xs text-warning-700">{{ pendingWarning }}</p>
      <button
        type="button"
        class="mt-2 w-full text-center text-sm text-neutral-600 underline hover:text-neutral-900"
        :disabled="busy"
        @click="signOut"
      >
        {{ isSetup ? t("offline.pin.logout") : t("offline.pin.forgot") }}
      </button>
    </form>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "../../i18n/index.js";
import { useAuthStore } from "../../stores/authStore";
import {
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  createPin,
  forgetPin,
  isValidPinFormat,
  pinState,
  unlockWithPin,
} from "../../services/offline/offlineCrypto.js";
import { clearOfflineCache } from "../../services/offline/offlineCache.js";
import { clearQueue } from "../../services/offline/offlineQueue.js";
import { offlineState } from "../../services/offline/offlineState.js";
import { afterUnlock } from "../../services/offline/offlineSync.js";

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const titleId = "offline-pin-title";
const pinId = "offline-pin-input";
const confirmId = "offline-pin-confirm";

const pin = ref("");
const confirm = ref("");
const error = ref("");
const busy = ref(false);
const pinInput = ref(null);

const isSetup = computed(() => pinState.status === "none");
const userId = computed(() => authStore.user?.id);

const pendingWarning = computed(() =>
  offlineState.queuePending > 0 ? t("offline.pin.pendingLost", { n: offlineState.queuePending }) : "",
);

async function submit() {
  error.value = "";
  if (!isValidPinFormat(pin.value)) {
    error.value = t("offline.pin.formatError", { min: PIN_MIN_LENGTH, max: PIN_MAX_LENGTH });
    return;
  }
  busy.value = true;
  try {
    if (isSetup.value) {
      if (pin.value !== confirm.value) {
        error.value = t("offline.pin.mismatch");
        return;
      }
      await createPin(userId.value, pin.value);
    } else {
      const result = await unlockWithPin(userId.value, pin.value);
      if (!result.ok) {
        pin.value = "";
        if (result.exhausted) {
          window.alert(t("offline.pin.wiped"));
          await wipeAndLogout();
          return;
        }
        error.value = t("offline.pin.wrong", { n: result.remaining });
        return;
      }
    }
    pin.value = "";
    confirm.value = "";
    afterUnlock();
  } catch {
    error.value = t("offline.pin.unavailable");
  } finally {
    busy.value = false;
  }
}

async function wipeAndLogout() {
  const id = userId.value;
  await clearOfflineCache();
  await clearQueue();
  forgetPin(id);
  await authStore.logout();
  router.push("/login");
}

async function signOut() {
  if (offlineState.queuePending > 0 && !window.confirm(t("offline.pin.pendingLost", { n: offlineState.queuePending }))) {
    return;
  }
  // « Code oublié » : les données locales sont effacées, un nouveau PIN sera
  // demandé après la reconnexion par mot de passe.
  await wipeAndLogout();
}

onMounted(async () => {
  await nextTick();
  pinInput.value?.focus();
});
</script>
