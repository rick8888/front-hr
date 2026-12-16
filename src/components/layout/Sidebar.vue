<template>
  <aside
    :class="[
      'mobile-full-height flex w-60 shrink-0 flex-col border-r border-white/[0.06] bg-navy text-slate-200',
      'fixed inset-y-0 left-0 z-[60] transform transition-transform duration-200 ease-out',
      'lg:static lg:top-auto lg:z-0 lg:translate-x-0',
      sidebarOpen ? 'translate-x-0' : '-translate-x-full',
    ]"
  >
    <!-- Marque -->
    <div class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4">
      <div class="flex min-w-0 items-center gap-2.5">
        <img src="/brand/bravorh-app-icon.png" alt="" class="h-7 w-7 shrink-0 rounded-md" />
        <span class="truncate text-sm font-semibold tracking-tight text-white">{{ t("app.name") }}</span>
      </div>
      <button
        type="button"
        class="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
        :aria-label="t('header.close')"
        @click="closeSidebar"
      >
        <X class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>

    <!-- Navigation -->
    <nav class="sidebar-scroll flex-1 overflow-y-auto px-2.5 py-3" :aria-label="t('header.menu')">
      <!-- Employé -->
      <ul v-if="authStore.isEmployee" class="space-y-px">
        <li>
          <RouterLink to="/dashboard-2" :class="navLinkClass(isActive('/dashboard-2'))">
            <LayoutDashboard :class="NAV_ICON_CLASS" aria-hidden="true" />
            <span>{{ t("nav.dashboard") }}</span>
          </RouterLink>
        </li>
        <li>
          <SelfServiceNavSection
            :open="isSectionOpen('self-service')"
            @toggle="toggleSection('self-service')"
          />
        </li>
        <li v-for="item in employeeNavigationExtras" :key="item.id">
          <RouterLink :to="item.path" :class="navLinkClass(isActive(item.path))">
            <component :is="item.icon" :class="NAV_ICON_CLASS" aria-hidden="true" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </li>
      </ul>

      <!-- Tenant -->
      <TenantSidebarNav v-else-if="authStore.isTenant" />

      <!-- Administration : modules regroupés par domaine -->
      <div v-else class="space-y-4">
        <section v-for="group in adminGroups" :key="group.id" :aria-labelledby="`nav-group-${group.id}`">
          <p :id="`nav-group-${group.id}`" :class="NAV_GROUP_LABEL_CLASS">{{ t(group.labelKey) }}</p>
          <ul class="space-y-px">
            <li v-for="entry in group.entries" :key="entry.id">
              <!-- Lien simple -->
              <RouterLink
                v-if="entry.kind === 'link'"
                :to="entry.path"
                :class="navLinkClass(isActive(entry.path))"
              >
                <component :is="entry.icon" :class="NAV_ICON_CLASS" aria-hidden="true" />
                <span class="truncate">{{ entry.label }}</span>
              </RouterLink>

              <!-- Self-service -->
              <SelfServiceNavSection
                v-else-if="entry.kind === 'self-service'"
                :open="isSectionOpen('self-service')"
                @toggle="toggleSection('self-service')"
              />

              <!-- Module avec sous-menu -->
              <template v-else>
                <button
                  type="button"
                  :class="navParentClass(sectionHasActive(entry))"
                  :aria-expanded="isSectionOpen(entry.id)"
                  @click="toggleSection(entry.id)"
                >
                  <component :is="entry.icon" :class="NAV_ICON_CLASS" aria-hidden="true" />
                  <span class="flex-1 truncate">{{ entry.label }}</span>
                  <ChevronDown
                    class="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150"
                    :class="{ 'rotate-180': isSectionOpen(entry.id) }"
                    aria-hidden="true"
                  />
                </button>
                <ul v-show="isSectionOpen(entry.id)" :class="NAV_SUB_LIST_CLASS">
                  <template v-for="sub in entry.items" :key="sub.id || sub.path">
                    <li
                      v-if="sub.type === 'group'"
                      class="px-3 pb-0.5 pt-2 text-2xs font-medium uppercase tracking-wider text-slate-500 first:pt-0.5"
                    >
                      {{ sub.label }}
                    </li>
                    <li v-else>
                      <RouterLink :to="sub.path" :class="navSubLinkClass(entry.isSubActive(sub.path))">
                        <span class="truncate">{{ sub.label }}</span>
                      </RouterLink>
                    </li>
                  </template>
                </ul>
              </template>
            </li>
          </ul>
        </section>
      </div>
    </nav>

    <!-- Thème -->
    <div class="shrink-0 border-t border-white/[0.08] px-3 py-3">
      <div
        class="grid grid-cols-2 gap-0.5 rounded-md bg-white/[0.05] p-0.5 text-xs font-medium"
        role="radiogroup"
        :aria-label="t('theme.label')"
      >
        <button
          v-for="option in themeOptions"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="theme === option.value"
          class="inline-flex h-7 items-center justify-center gap-1.5 rounded transition-colors"
          :class="theme === option.value ? 'bg-white/[0.12] text-white' : 'text-slate-400 hover:text-white'"
          @click="setTheme(option.value)"
        >
          <component :is="option.icon" class="h-3.5 w-3.5" aria-hidden="true" />
          {{ t(option.labelKey) }}
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  Briefcase,
  Building2,
  CalendarDays,
  ChevronDown,
  Clock,
  FileCheck2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  BarChart3,
  Laptop,
  MessageSquare,
  Moon,
  Receipt,
  Settings,
  StickyNote,
  Sun,
  UserSearch,
  Users,
  Wallet,
  X,
} from "lucide-vue-next";
import { useAuthStore } from "../../stores/authStore";
import { useI18n } from "../../i18n/index.js";
import { useAppShell } from "../../composables/useAppShell.js";
import { useTheme } from "../../composables/useTheme.js";
import SelfServiceNavSection from "./SelfServiceNavSection.vue";
import TenantSidebarNav from "./TenantSidebarNav.vue";
import { pathMatchesSelfServiceMenu } from "../../config/selfServiceNav.js";
import {
  NAV_GROUP_LABEL_CLASS,
  NAV_ICON_CLASS,
  NAV_SUB_LIST_CLASS,
  navLinkClass,
  navParentClass,
  navSubLinkClass,
} from "./navStyles.js";

const route = useRoute();
const authStore = useAuthStore();
const { t, locale } = useI18n();
const { sidebarOpen, closeSidebar } = useAppShell();
const { theme, setTheme } = useTheme();

const themeOptions = [
  { value: "light", labelKey: "theme.light", icon: Sun },
  { value: "dark", labelKey: "theme.dark", icon: Moon },
];

/** Un seul sous-menu ouvert à la fois. */
const openSection = ref(null);

function isSectionOpen(id) {
  return openSection.value === id;
}

function toggleSection(id) {
  openSection.value = openSection.value === id ? null : id;
}

function sectionHasActive(entry) {
  return entry.items.some((sub) => sub.type !== "group" && entry.isSubActive(sub.path));
}

/* ——— Menus (labelKey + t(), réactifs à locale) ——— */
function withLabels(items) {
  return items.map((item) => ({ ...item, label: t(item.labelKey) }));
}

const organizationSubItems = computed(() => {
  void locale.value;
  return withLabels([
    { labelKey: "nav.org.teams", path: "/organization/team" },
    { labelKey: "nav.org.departments", path: "/organization/departments" },
    { labelKey: "nav.org.designations", path: "/organization/designation" },
    { labelKey: "nav.org.sites", path: "/organization/sites" },
  ]);
});

const employeeManagementSubItems = computed(() => {
  void locale.value;
  const canManage = authStore.can("employees.manage");
  const items = [
    { id: "e-all", labelKey: "nav.employees.all", path: "/employees" },
    canManage
      ? { id: "e-new", labelKey: "nav.employees.add", path: "/employees/new" }
      : null,
    { type: "group", labelKey: "nav.employees.categories", id: "e-cat" },
    { id: "e-onb", labelKey: "nav.employees.onboarding", path: "/employees/categories/onboarding" },
    canManage
      ? { id: "e-offboarding", labelKey: "nav.employees.offboarding", path: "/employees/offboarding" }
      : null,
    {
      id: "e-prob",
      labelKey: "nav.employees.probation",
      path: canManage ? "/employees/probation" : "/employees/categories/on-probation",
    },
    { id: "e-inact", labelKey: "nav.employees.inactive", path: "/employees/categories/inactive" },
    {
      id: "e-term",
      labelKey: "nav.employees.terminated",
      path: "/employees/categories/terminated",
    },
    { type: "group", labelKey: "nav.employees.development", id: "e-development" },
    {
      id: "e-performance",
      labelKey: "nav.employees.performance",
      path: "/performance-reviews",
    },
  ].filter(Boolean);

  return withLabels(items);
});

const attendanceSubItems = computed(() => {
  void locale.value;
  const canOrg = authStore.can("organization.manage");
  const canSettings = authStore.can("settings.manage");
  const canConfigureShifts = canOrg || canSettings;
  const items = [
    { id: "a-all", labelKey: "nav.attendance.records", path: "/attendance" },
    canConfigureShifts
      ? { id: "a-shift", labelKey: "nav.attendance.shifts", path: "/attendance/shifts" }
      : null,
    canSettings
      ? { id: "a-type", labelKey: "nav.attendance.types", path: "/attendance/types" }
      : null,
    canOrg
      ? { id: "a-hol", labelKey: "nav.attendance.holidays", path: "/holidays" }
      : null,
    {
      id: "a-reg",
      labelKey: "nav.attendance.regularizations",
      path: "/attendance/regularizations",
    },
    { id: "a-dev", labelKey: "nav.attendance.devices", path: "/attendance/devices" },
    { type: "group", labelKey: "nav.attendance.reports", id: "a-rep" },
    { id: "a-daily", labelKey: "nav.attendance.daily", path: "/attendance/reports/daily" },
    {
      id: "a-month",
      labelKey: "nav.attendance.monthly",
      path: "/attendance/reports/monthly-summary",
    },
    {
      id: "a-late",
      labelKey: "nav.attendance.late",
      path: "/attendance/reports/late-arrivals",
    },
    {
      id: "a-ot",
      labelKey: "nav.attendance.overtime",
      path: "/attendance/reports/overtime",
    },
    {
      id: "a-dept",
      labelKey: "nav.attendance.byDept",
      path: "/attendance/reports/department-comparison",
    },
  ].filter(Boolean);

  return withLabels(items);
});

const leaveManagementSubItems = computed(() => {
  void locale.value;
  const canReports = authStore.can("reports.view", "leave.manage");
  const items = [
    { id: "l-req", labelKey: "nav.leave.requests", path: "/leave-requests" },
    {
      id: "l-comp",
      labelKey: "nav.leave.compOff",
      path: "/leave-management/compensatory-offs",
    },
    {
      id: "l-cal",
      labelKey: "nav.leave.teamCalendar",
      path: "/leave-management/team-calendar",
    },
    { id: "l-types", labelKey: "nav.leave.types", path: "/leave-management/types" },
    { id: "l-bal", labelKey: "nav.leave.balances", path: "/leave-management/balance" },
    canReports
      ? { type: "group", labelKey: "nav.leave.reports", id: "l-rep" }
      : null,
    canReports
      ? {
          id: "l-dash",
          labelKey: "nav.leave.overview",
          path: "/leave-management/reports/dashboard",
        }
      : null,
    canReports
      ? {
          id: "l-lbal",
          labelKey: "nav.leave.balanceReport",
          path: "/leave-management/reports/leave-balance",
        }
      : null,
    canReports
      ? {
          id: "l-hist",
          labelKey: "nav.leave.history",
          path: "/leave-management/reports/leave-history",
        }
      : null,
    canReports
      ? {
          id: "l-stat",
          labelKey: "nav.leave.byDept",
          path: "/leave-management/reports/department-statistics",
        }
      : null,
    canReports
      ? {
          id: "l-comp2",
          labelKey: "nav.leave.compliance",
          path: "/leave-management/reports/compliance",
        }
      : null,
  ].filter(Boolean);

  return withLabels(items);
});

const payrollSubItems = computed(() => {
  void locale.value;
  return withLabels([
    { id: "pd", labelKey: "nav.payroll.dashboard", path: "/payroll/dashboard" },
    { id: "pr", labelKey: "nav.payroll.records", path: "/payroll/records" },
    { id: "ppb", labelKey: "nav.payroll.paymentBatches", path: "/payroll/payment-batches" },
    { id: "pfs", labelKey: "nav.payroll.finalSettlements", path: "/payroll/final-settlements" },
    { id: "pacc", labelKey: "nav.payroll.accountingExport", path: "/payroll/accounting-export" },
    { id: "pclo", labelKey: "nav.payroll.closures", path: "/payroll/closures" },
    { id: "psim", labelKey: "nav.payroll.salarySimulator", path: "/payroll/salary-simulator" },
    { id: "pann", labelKey: "nav.payroll.annualSummary", path: "/payroll/annual-summary" },
    { type: "group", labelKey: "nav.payroll.setup", id: "pg-setup" },
    { id: "pc", labelKey: "nav.payroll.components", path: "/payroll/components" },
    { id: "pm", labelKey: "nav.payroll.modifiers", path: "/payroll/modifiers" },
    { id: "ps", labelKey: "nav.payroll.structures", path: "/payroll/salary-structures" },
    { type: "group", labelKey: "nav.payroll.reports", id: "pg-reports" },
    {
      id: "preg",
      labelKey: "nav.payroll.register",
      path: "/payroll/reports/payroll-register",
    },
    {
      id: "pdep",
      labelKey: "nav.payroll.byDept",
      path: "/payroll/reports/department-summary",
    },
    {
      id: "ptax",
      labelKey: "nav.payroll.tax",
      path: "/payroll/reports/tax-summary",
    },
    {
      id: "phist",
      labelKey: "nav.payroll.history",
      path: "/payroll/reports/employee-history",
    },
    {
      id: "pevol",
      labelKey: "nav.payroll.complianceEvolution",
      path: "/compliance/declarations?tab=evolution",
    },
    { type: "group", labelKey: "nav.payroll.system", id: "pg-sys" },
    { id: "pset", labelKey: "nav.payroll.settings", path: "/payroll/settings" },
    { id: "pfx", labelKey: "nav.payroll.exchangeRates", path: "/payroll/exchange-rates" },
  ]);
});

/* ——— Modèle de navigation admin, groupé par domaine ———
 * Les conditions de permission et les chemins sont ceux de la version précédente. */
function link(id, labelKey, path, icon) {
  return { kind: "link", id, label: t(labelKey), path, icon };
}

function moduleEntry(id, labelKey, icon, items, isSubActive) {
  return { kind: "section", id, label: t(labelKey), icon, items, isSubActive };
}

const adminGroups = computed(() => {
  void locale.value;
  const can = (...perms) => authStore.can(...perms);

  const groups = [
    {
      id: "general",
      labelKey: "nav.group.general",
      entries: [
        can("dashboard.view") && link("dashboard", "nav.dashboard", "/dashboard", LayoutDashboard),
        can("reports.view", "payroll.view", "payroll.manage") && link("hr-analytics", "nav.reports.hr", "/reports/hr", BarChart3),
        link("chat", "nav.chat", "/chat", MessageSquare),
      ],
    },
    {
      id: "hr",
      labelKey: "nav.group.hr",
      entries: [
        can("employees.view", "employees.manage") &&
          moduleEntry("employees", "nav.employees", Users, employeeManagementSubItems.value, isEmployeeManagementSubActive),
        can("organization.manage") &&
          moduleEntry("organization", "nav.organization", Building2, organizationSubItems.value, isOrganizationSubActive),
        can("attendance.manage") &&
          moduleEntry("attendance", "nav.attendance", Clock, attendanceSubItems.value, isAttendanceSubActive),
        can("leave.manage") &&
          moduleEntry("leave", "nav.leave", CalendarDays, leaveManagementSubItems.value, isLeaveManagementSubActive),
        can("leave.manage", "employees.manage") &&
          link("documents", "nav.leave.documents", "/employee-documents", FileText),
      ],
    },
    {
      id: "payroll",
      labelKey: "nav.group.payroll",
      entries: [
        can("payroll.view", "payroll.manage") &&
          moduleEntry("payroll", "nav.payroll", Wallet, payrollSubItems.value, isPayrollSubActive),
        can("leave.manage", "payroll.view") && link("expenses", "nav.leave.expenses", "/expenses", Receipt),
        can("reports.view") &&
          link("declarations", "nav.secondary.declarations", "/compliance/declarations", FileCheck2),
      ],
    },
    {
      id: "talent",
      labelKey: "nav.group.talent",
      entries: can("organization.manage", "employees.manage")
        ? [
            link("training", "nav.secondary.training", "/admin-trainings", GraduationCap),
            link("equipment", "nav.secondary.equipment", "/admin-equipments", Laptop),
            link("recruitment", "nav.secondary.recruitment", "/recruitment", Briefcase),
            link("candidates", "nav.secondary.candidates", "/candidates", UserSearch),
          ]
        : [],
    },
    {
      id: "workspace",
      labelKey: "nav.group.workspace",
      entries: [can("self_service.access") && { kind: "self-service", id: "self-service" }],
    },
    {
      id: "admin",
      labelKey: "nav.group.admin",
      entries: [can("settings.manage") && link("settings", "nav.secondary.settings", "/settings", Settings)],
    },
  ];

  return groups
    .map((group) => ({ ...group, entries: group.entries.filter(Boolean) }))
    .filter((group) => group.entries.length > 0);
});

const employeeNavigationExtras = computed(() => {
  void locale.value;
  return withLabels([
    { id: 9, labelKey: "nav.notes", path: "/notes", icon: StickyNote },
    { id: 10, labelKey: "nav.chat", path: "/chat", icon: MessageSquare },
  ]);
});

/* ——— Active states ——— */
function isOrganizationSubActive(path) {
  return route.path === path || route.path.startsWith(path + "/");
}

function isEmployeeManagementSubActive(path) {
  if (path === "/employees") {
    return (
      route.path === "/employees" ||
      (route.path.startsWith("/employees/") &&
        route.path !== "/employees/new" &&
        !route.path.startsWith("/employees/categories"))
    );
  }
  return route.path === path || route.path.startsWith(path + "/");
}

function isAttendanceSubActive(path) {
  if (path === "/attendance") return route.path === "/attendance";
  if (path === "/holidays") return route.path.startsWith("/holidays");
  return route.path === path || route.path.startsWith(path + "/");
}

function isLeaveManagementSubActive(path) {
  return route.path === path || route.path.startsWith(path + "/");
}

function isPayrollSubActive(path) {
  if (!path) return false;
  const [base, query = ""] = String(path).split("?");
  if (base === "/expenses") {
    return route.path === "/expenses" || route.path.startsWith("/expenses/");
  }
  if (base === "/payroll/records") {
    return (
      route.path === "/payroll/records" ||
      route.path.startsWith("/payroll/show/") ||
      route.path.startsWith("/payroll/generate")
    );
  }
  if (base === "/payroll/salary-structures") {
    return route.path.startsWith("/payroll/salary-structures");
  }
  if (base === "/compliance/declarations" && query.includes("tab=evolution")) {
    return route.path === "/compliance/declarations" && route.query.tab === "evolution";
  }
  return route.path === base || route.path.startsWith(base + "/");
}

const isActive = (path) => route.path === path;

function sectionFromPath(path) {
  if (path.startsWith("/employees") || path.startsWith("/performance-reviews")) return "employees";
  if (path.startsWith("/organization")) return "organization";
  if (
    path === "/attendance" ||
    path.startsWith("/attendance/") ||
    path.startsWith("/holidays")
  ) {
    return "attendance";
  }
  if (path.startsWith("/payroll")) return "payroll";
  if (
    path.startsWith("/leave-management") ||
    path === "/leave-requests" ||
    path.startsWith("/leave-requests/")
  ) {
    return "leave";
  }
  if (
    path === "/expenses" ||
    path.startsWith("/expenses/") ||
    path === "/employee-documents" ||
    path.startsWith("/employee-documents/")
  ) return null;
  if (pathMatchesSelfServiceMenu(path)) return "self-service";
  return null;
}

watch(
  () => route.path,
  (path) => {
    const next = sectionFromPath(path);
    openSection.value = next;
  },
  { immediate: true }
);
</script>
