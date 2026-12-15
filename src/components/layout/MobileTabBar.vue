<template>
  <!-- Barre d'onglets façon application mobile (< lg). Les onglets reprennent
       les entrées de la sidebar avec les mêmes permissions ; « Menu » ouvre la sidebar. -->
  <nav
    class="mobile-tabbar fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-surface lg:hidden print:hidden"
    :aria-label="t('header.menu')"
  >
    <ul class="mx-auto flex h-16 max-w-xl items-stretch">
      <template v-for="(tab, idx) in tabs" :key="tab.id">
        <!-- Emplacement du bouton de pointage (rendu par EmployeeWorkTimerFab) -->
        <li v-if="withCenterSlot && idx === centerIndex" class="w-16 shrink-0" aria-hidden="true" />
        <li class="min-w-0 flex-1">
          <RouterLink
            :to="tab.path"
            class="mobile-tab"
            :class="isActive(tab) ? 'text-primary-600' : 'text-neutral-500'"
            :aria-current="isActive(tab) ? 'page' : undefined"
          >
            <component :is="tab.icon" class="h-[22px] w-[22px]" :stroke-width="isActive(tab) ? 2.25 : 1.75" aria-hidden="true" />
            <span class="truncate">{{ tab.label }}</span>
          </RouterLink>
        </li>
      </template>
      <li class="min-w-0 flex-1">
        <button
          type="button"
          class="mobile-tab w-full"
          :class="sidebarOpen ? 'text-primary-600' : 'text-neutral-500'"
          :aria-expanded="sidebarOpen"
          @click="toggleSidebar"
        >
          <LayoutGrid class="h-[22px] w-[22px]" :stroke-width="sidebarOpen ? 2.25 : 1.75" aria-hidden="true" />
          <span class="truncate">{{ t("header.menu") }}</span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { CalendarDays, Clock, LayoutDashboard, LayoutGrid, MessageSquare, Users, Wallet } from "lucide-vue-next";
import { useAppShell } from "../../composables/useAppShell.js";
import { useMobileTabs } from "../../composables/useMobileTabs.js";
import { useI18n } from "../../i18n/index.js";

defineProps({
  /** Réserve la place centrale du bouton de pointage. */
  withCenterSlot: { type: Boolean, default: false },
});

const { t } = useI18n();
const route = useRoute();
const { sidebarOpen, toggleSidebar } = useAppShell();
const { tabs: tabDefs } = useMobileTabs();

const ICONS = { home: LayoutDashboard, employees: Users, attendance: Clock, leave: CalendarDays, payslips: Wallet, chat: MessageSquare };

const tabs = computed(() =>
  tabDefs.value.map((tab) => ({ ...tab, icon: ICONS[tab.id], label: t(tab.labelKey) })),
);

const centerIndex = computed(() => Math.ceil(tabs.value.length / 2));

function isActive(tab) {
  if (sidebarOpen.value) return false;
  const p = route.path;
  return tab.match.some((m) => p === m || p.startsWith(`${m}/`));
}

</script>
