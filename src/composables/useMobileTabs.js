import { computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "../stores/authStore";

/**
 * Onglets de la barre mobile. Les chemins et permissions sont ceux de la sidebar :
 * un onglet n'apparaît que si l'entrée correspondante y est visible.
 */
export function useMobileTabs() {
  const authStore = useAuthStore();
  const route = useRoute();

  /** Le bouton de pointage occupe le centre de la barre (mêmes rôles qu'AppLayout). */
  const hasTimer = computed(() => authStore.isEmployee || authStore.user?.role === "team_manager");

  /** Le tenant et le super-admin gardent la navigation par menu latéral. */
  const enabled = computed(() => !authStore.isTenant);

  const tabs = computed(() => {
    if (!enabled.value) return [];
    if (authStore.isEmployee) {
      return [
        { id: "home", labelKey: "common.home", path: "/dashboard-2", match: ["/dashboard-2"] },
        {
          id: "leave",
          labelKey: "nav.leave",
          path: "/self-service/leave-requests",
          match: ["/self-service/leave-requests", "/self-service/my-leave-balance", "/self-service/my-compensatory-offs"],
        },
        { id: "payslips", labelKey: "nav.tab.payslips", path: "/self-service/payslips", match: ["/self-service/payslips"] },
      ];
    }
    const can = (...perms) => authStore.can(...perms);
    const candidates = [
      can("dashboard.view") && { id: "home", labelKey: "common.home", path: "/dashboard", match: ["/dashboard"] },
      can("employees.view", "employees.manage") && {
        id: "employees",
        labelKey: "nav.employees",
        path: "/employees",
        match: ["/employees", "/employee"],
      },
      can("attendance.manage") && {
        id: "attendance",
        labelKey: "nav.attendance",
        path: "/attendance",
        match: ["/attendance", "/holidays"],
      },
      can("leave.manage") && {
        id: "leave",
        labelKey: "nav.leave",
        path: "/leave-requests",
        match: ["/leave-requests", "/leave-types", "/leave-balance", "/compensatory-offs", "/leave-management"],
      },
      { id: "chat", labelKey: "nav.chat", path: "/chat", match: ["/chat"] },
    ].filter(Boolean);
    return candidates.slice(0, hasTimer.value ? 3 : 4);
  });

  const showTabBar = computed(() => tabs.value.length > 0);

  /** Page de détail ou formulaire : l'en-tête mobile affiche un bouton retour. */
  const isDetailPage = computed(
    () => Object.keys(route.params || {}).length > 0 || /\/(new|edit|create|request)$/.test(route.path),
  );

  const homePath = computed(() => tabs.value[0]?.path || "/");

  return { tabs, showTabBar, hasTimer, isDetailPage, homePath };
}
