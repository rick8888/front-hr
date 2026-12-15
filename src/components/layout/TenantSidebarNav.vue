<template>
  <ul class="space-y-px">
    <li v-for="item in TENANT_NAV" :key="item.id">
      <RouterLink :to="item.path" :class="navLinkClass(isActive(item.path))">
        <component :is="TENANT_ICONS[item.id] || Circle" :class="NAV_ICON_CLASS" aria-hidden="true" />
        <span class="truncate">{{ t(item.labelKey) }}</span>
      </RouterLink>
    </li>
  </ul>
</template>

<script setup>
import { useRoute } from "vue-router";
import {
  BarChart3,
  Building,
  CalendarClock,
  Circle,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  Package,
  Users,
} from "lucide-vue-next";
import { TENANT_NAV } from "../../config/tenantNav.js";
import { useI18n } from "../../i18n/index.js";
import { NAV_ICON_CLASS, navLinkClass } from "./navStyles.js";

const route = useRoute();
const { t } = useI18n();

/** Icônes par identifiant d'entrée (tenantNav.js garde ses emojis historiques, non affichés). */
const TENANT_ICONS = {
  dashboard: LayoutDashboard,
  subscription: Package,
  billings: CreditCard,
  usage: BarChart3,
  deadlines: CalendarClock,
  users: Users,
  company: Building,
  support: LifeBuoy,
  chat: MessageSquare,
};

function isActive(path) {
  const base = String(path).split("?")[0];
  return route.path === base || route.path.startsWith(`${base}/`);
}
</script>
