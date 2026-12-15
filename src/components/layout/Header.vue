<template>
  <header
    class="flex h-[calc(3.5rem+env(safe-area-inset-top))] min-w-0 items-center justify-between gap-3 border-b border-neutral-200 bg-surface px-4 pt-[env(safe-area-inset-top)] sm:px-6"
  >
    <!-- Gauche : menu mobile + fil d'Ariane -->
    <div class="flex min-w-0 items-center gap-2">
      <button
        v-if="showTabBar && isDetailPage"
        type="button"
        class="btn-icon -ml-2 h-9 w-9 lg:hidden"
        :aria-label="t('common.back')"
        @click="goBack"
      >
        <ChevronLeft class="h-6 w-6" aria-hidden="true" />
      </button>
      <button
        v-if="!showTabBar"
        type="button"
        class="btn-icon h-9 w-9 lg:hidden"
        :aria-label="sidebarOpen ? t('header.close') : t('header.menu')"
        :aria-expanded="sidebarOpen"
        @click="toggleSidebar"
      >
        <X v-if="sidebarOpen" class="h-5 w-5" aria-hidden="true" />
        <Menu v-else class="h-5 w-5" aria-hidden="true" />
      </button>
      <nav v-if="pageTitle" class="flex min-w-0 items-center gap-1.5 text-sm" :aria-label="t('common.breadcrumb')">
        <template v-if="moduleLabel">
          <span class="hidden truncate text-neutral-500 sm:inline">{{ moduleLabel }}</span>
          <ChevronRight class="hidden h-3.5 w-3.5 shrink-0 text-neutral-400 sm:inline" aria-hidden="true" />
        </template>
        <span class="truncate font-medium text-neutral-900 max-sm:text-base max-sm:font-semibold" aria-current="page">{{ pageTitle }}</span>
      </nav>
      <p v-else class="truncate text-sm font-medium text-neutral-900">
        {{ t("header.hello", { name: firstName }) }}
      </p>
    </div>

    <!-- Centre : recherche -->
    <div class="hidden min-w-0 flex-1 justify-center px-4 lg:flex">
      <div class="relative w-full max-w-sm">
        <Search class="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
        <input
          type="search"
          :placeholder="t('header.searchPlaceholder')"
          class="input-base h-8 bg-neutral-50 pl-8"
        />
      </div>
    </div>

    <!-- Droite : notifications + profil -->
    <div class="flex shrink-0 items-center gap-1 sm:gap-2">
      <CircularNotification
        :notifications="notifications"
        @mark-read="handleMarkAsRead"
        @click="handleNotificationClick"
        @view-all="handleViewAll"
      />

      <div ref="profileDropdownRef" class="relative">
        <button
          type="button"
          class="flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-neutral-100"
          :aria-expanded="isProfileDropdownOpen"
          aria-haspopup="menu"
          @click="toggleProfileDropdown"
        >
          <EmployeeAvatar
            :name="authStore.user?.name || 'User'"
            :avatar-url="authStore.user?.avatar_url || authStore.user?.avatarUrl"
            size-class="h-7 w-7 text-xs font-semibold"
            fallback-class="text-white"
            :style="{ backgroundColor: getUserInitialsColor() }"
          />
          <div class="hidden text-left md:block">
            <p class="text-[13px] font-medium leading-4 text-neutral-900">{{ authStore.user?.name || 'User' }}</p>
            <p class="text-2xs text-neutral-500">
              {{ authStore.user?.company || authStore.user?.designation || authStore.user?.role || 'User' }}
            </p>
          </div>
          <ChevronDown class="hidden h-3.5 w-3.5 text-neutral-400 sm:block" aria-hidden="true" />
        </button>

        <div
          v-if="isProfileDropdownOpen"
          class="absolute right-0 z-50 mt-1 w-56 rounded-md border border-neutral-200 bg-surface py-1 shadow-md"
          role="menu"
        >
          <div class="border-b border-neutral-200 px-3 py-2.5">
            <p class="truncate text-sm font-medium text-neutral-900">{{ authStore.user?.name || 'User' }}</p>
            <p class="truncate text-xs text-neutral-500">{{ authStore.user?.email || '' }}</p>
          </div>
          <div class="py-1">
            <button type="button" role="menuitem" class="menu-item" @click="goToProfile">
              <User class="h-4 w-4 text-neutral-500" aria-hidden="true" />
              {{ t("header.profile") }}
            </button>
            <router-link
              v-if="authStore.isAdmin"
              to="/settings"
              role="menuitem"
              class="menu-item"
              @click="closeDropdown"
            >
              <Settings class="h-4 w-4 text-neutral-500" aria-hidden="true" />
              {{ t("header.settings") }}
            </router-link>
          </div>
          <div class="border-t border-neutral-200 py-1">
            <button
              type="button"
              role="menuitem"
              class="menu-item text-error-600 hover:bg-error-50 hover:text-error-700"
              @click="handleLogout"
            >
              <LogOut class="h-4 w-4" aria-hidden="true" />
              {{ t("header.logout") }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Menu, Search, Settings, User, X } from "lucide-vue-next";
import { useAuthStore } from "../../stores/authStore";
import { useMobileTabs } from "../../composables/useMobileTabs.js";
import { useI18n } from "../../i18n/index.js";
import { offlineState } from "../../services/offline/offlineState.js";
import { useAppShell } from "../../composables/useAppShell.js";
import CircularNotification from "../common/CircularNotification.vue";
import EmployeeAvatar from "../common/EmployeeAvatar.vue";

const router = useRouter();
const route = useRoute();
const { showTabBar, isDetailPage, homePath } = useMobileTabs();

/** Retour façon application : historique si possible, sinon accueil de l'onglet. */
function goBack() {
  if (window.history.state?.back) router.back();
  else router.push(homePath.value);
}
const authStore = useAuthStore();
const { t } = useI18n();
const { sidebarOpen, toggleSidebar } = useAppShell();
const isProfileDropdownOpen = ref(false);
const profileDropdownRef = ref(null);

// Notifications data
const notifications = ref([
  {
    id: 1,
    type: "leave",
    title: "Demande de congé approuvée",
    message: "Votre demande de congé du 15 au 20 janvier a été approuvée",
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
  },
  {
    id: 2,
    type: "payslip",
    title: "Nouvelle fiche de paie disponible",
    message: "Votre fiche de paie de décembre 2025 est maintenant disponible",
    read: false,
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
  },
  {
    id: 3,
    type: "attendance",
    title: "Rappel de pointage",
    message: "N'oubliez pas de pointer votre arrivée aujourd'hui",
    read: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
  },
  {
    id: 4,
    type: "info",
    title: "Mise à jour du système",
    message: "Une nouvelle version de l'application est disponible",
    read: true,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
  },
]);

const handleMarkAsRead = (notificationId) => {
  if (notificationId === null) {
    // Mark all as read
    notifications.value.forEach((n) => (n.read = true));
  } else {
    // Mark specific notification as read
    const notification = notifications.value.find((n) => n.id === notificationId);
    if (notification) {
      notification.read = true;
    }
  }
};

const handleNotificationClick = (notification) => {
  // Handle notification click - navigate to relevant page
  console.log("Notification clicked:", notification);
  // Example: router.push(`/notifications/${notification.id}`);
};

const handleViewAll = () => {
  // Navigate to all notifications page
  router.push("/notifications");
};

const toggleProfileDropdown = () => {
  isProfileDropdownOpen.value = !isProfileDropdownOpen.value;
};

const closeDropdown = () => {
  isProfileDropdownOpen.value = false;
};

const goToProfile = () => {
  closeDropdown();
  router.push("/profile");
};

const handleLogout = async () => {
  // Actions faites hors connexion pas encore envoyées : elles seraient perdues.
  if (
    offlineState.queuePending > 0 &&
    !window.confirm(t("offline.pin.pendingLost", { n: offlineState.queuePending }))
  ) {
    return;
  }
  await authStore.logout();
  router.push("/login");
};

// Close dropdown when clicking outside
const handleClickOutside = (event) => {
  if (
    profileDropdownRef.value &&
    !profileDropdownRef.value.contains(event.target)
  ) {
    isProfileDropdownOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
});

// Get user initials for avatar
const getUserInitials = () => {
  if (!authStore.user?.name) return "U";
  const names = authStore.user.name.split(" ");
  if (names.length >= 2) {
    return (names[0][0] + names[1][0]).toUpperCase();
  }
  return names[0][0].toUpperCase();
};

// Get color for user initials based on name
const getUserInitialsColor = () => {
  // Use a simple hash to get consistent colors
  if (!authStore.user?.name) return "#475569";
  const name = authStore.user.name;
  const colors = [
    "#2563EB", "#0F766E", "#475569", "#B45309",
    "#1D4ED8", "#15803D", "#9F1239", "#334155"
  ];
  const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
};

/** Titre de la page courante (meta.titleKey des routes). */
const pageTitle = computed(() => (route.meta?.titleKey ? t(route.meta.titleKey) : ""));

/** Module de rattachement, déduit du premier segment d'URL. */
const MODULE_BY_SEGMENT = {
  employees: "nav.employees",
  "performance-reviews": "nav.employees",
  organization: "nav.organization",
  attendance: "nav.attendance",
  holidays: "nav.attendance",
  "leave-management": "nav.leave",
  "leave-requests": "nav.leave",
  payroll: "nav.payroll",
  compliance: "nav.group.payroll",
  "self-service": "nav.selfService",
};

const moduleLabel = computed(() => {
  const segment = route.path.split("/")[1] || "";
  const key = MODULE_BY_SEGMENT[segment];
  if (!key) return "";
  const label = t(key);
  return label === pageTitle.value ? "" : label;
});

const firstName = computed(
  () => authStore.user?.name?.split(" ")[0] || "User"
);
</script>

<style scoped></style>
