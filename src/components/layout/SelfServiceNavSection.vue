<template>
  <div>
    <button
      type="button"
      :aria-expanded="open"
      aria-controls="self-service-submenu"
      :class="navParentClass(sectionActive)"
      @click="emit('toggle')"
    >
      <CircleUser :class="NAV_ICON_CLASS" aria-hidden="true" />
      <span class="flex-1 truncate">{{ t("nav.selfService") }}</span>
      <ChevronDown
        class="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150"
        :class="{ 'rotate-180': open }"
        aria-hidden="true"
      />
    </button>

    <ul id="self-service-submenu" v-show="open" :class="NAV_SUB_LIST_CLASS">
      <li v-for="sub in SELF_SERVICE_MENU" :key="sub.path">
        <RouterLink :to="sub.path" :class="navSubLinkClass(isSubActive(sub.path))">
          <span class="truncate">{{ t(sub.labelKey) }}</span>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { ChevronDown, CircleUser } from "lucide-vue-next";
import { SELF_SERVICE_MENU, pathMatchesSelfServiceMenu } from "../../config/selfServiceNav.js";
import { useI18n } from "../../i18n/index.js";
import { NAV_ICON_CLASS, NAV_SUB_LIST_CLASS, navParentClass, navSubLinkClass } from "./navStyles.js";

defineProps({
  open: { type: Boolean, default: false },
});
const emit = defineEmits(["toggle"]);

const route = useRoute();
const { t } = useI18n();

const sectionActive = computed(() => pathMatchesSelfServiceMenu(route.path));

function isSubActive(menuPath) {
  const p = route.path;
  if (p === menuPath) return true;
  if (!p.startsWith(menuPath + "/")) return false;
  return !SELF_SERVICE_MENU.some(
    (item) =>
      item.path !== menuPath &&
      item.path.startsWith(menuPath + "/") &&
      (p === item.path || p.startsWith(item.path + "/"))
  );
}
</script>
