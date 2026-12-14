<template>
  <div id="app" class="min-h-screen bg-neutral-50">
    <OfflineBanner />
    <OfflinePinGate v-if="pinGateVisible" />
    <template v-else>
      <AppLayout v-if="usesStandardLayout">
        <RouterView />
      </AppLayout>
      <RouterView v-else />
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "./stores/authStore";
import { useEntityStatusCatalogStore } from "./stores/entityStatusCatalog.store.js";
import { isPublicPath } from "./router/publicRoutes.js";
import AppLayout from "./components/layout/AppLayout.vue";
import OfflineBanner from "./components/common/OfflineBanner.vue";
import OfflinePinGate from "./components/common/OfflinePinGate.vue";
import { isOfflineEligible } from "./services/offline/offlineCache.js";
import { isCryptoAvailable, lockPin, pinState, syncPinState } from "./services/offline/offlineCrypto.js";
import { refreshQueueCounts } from "./services/offline/offlineQueue.js";
import { startOfflineSync } from "./services/offline/offlineSync.js";

/** Verrouillage automatique après 5 minutes en arrière-plan. */
const AUTO_LOCK_MS = 5 * 60 * 1000;

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const statusCatalog = useEntityStatusCatalogStore();

const isPublicPage = computed(() => isPublicPath(route.path));

const usesStandardLayout = computed(() => {
  return (
    authStore.isAuthenticated &&
    !isPublicPage.value &&
    !route.path.startsWith("/sup-admin")
  );
});

/**
 * Salariés et managers : un code PIN protège les données gardées sur le
 * téléphone. Sans chiffrement disponible (page non HTTPS), pas de mode
 * hors-ligne et pas de PIN.
 */
const offlineEligible = computed(
  () => authStore.isAuthenticated && isOfflineEligible(authStore.user) && isCryptoAvailable()
);

const pinGateVisible = computed(
  () => offlineEligible.value && !isPublicPage.value && pinState.status !== "unlocked"
);

watch(
  () => [authStore.isAuthenticated, authStore.user?.id],
  () => {
    const id = offlineEligible.value ? authStore.user.id : null;
    syncPinState(id);
    if (id) refreshQueueCounts(id);
  },
  { immediate: true }
);

let hiddenAt = null;
function onVisibilityChange() {
  if (document.visibilityState === "hidden") {
    hiddenAt = Date.now();
  } else if (hiddenAt !== null && Date.now() - hiddenAt > AUTO_LOCK_MS) {
    hiddenAt = null;
    lockPin();
  }
}

onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onVisibilityChange);
});

watch(
  () => authStore.isAuthenticated,
  (ok) => {
    if (ok) statusCatalog.load();
  }
);

onMounted(async () => {
  startOfflineSync();
  document.addEventListener("visibilitychange", onVisibilityChange);
  await authStore.initAuth();

  if (!authStore.isAuthenticated && !isPublicPage.value) {
    router.push("/login");
    return;
  }

  if (authStore.isAuthenticated) {
    await statusCatalog.load();
  }
});
</script>

<style scoped></style>
