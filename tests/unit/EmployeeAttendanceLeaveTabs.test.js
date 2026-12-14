import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it } from "vitest";
import EmployeeAttendanceTab from "../../src/components/employee/view/EmployeeAttendanceTab.vue";
import EmployeeLeaveTab from "../../src/components/employee/view/EmployeeLeaveTab.vue";
import { statusBadge } from "../../src/components/employee/view/useEmployeeViewFormat.js";
import { setLocale } from "../../src/i18n/index.js";

// La directive de tableau responsive n'est pas utile ici.
const global = { directives: { responsiveTableCards: {} } };

const employee = {
  kpis: { attendanceRate: 92.345, presentDays: 20, plannedDays: 22, lateArrivals: 2, absentDays: 1 },
  attendanceLog: [
    { date: "2026-12-10", day: "Jeudi", shift: "Jour", checkIn: "08:02", checkOut: "17:00", workHours: "8h58", status: "Late", remarks: "" },
  ],
  leaveBalances: [{ name: "Congé annuel", remaining: 12, used: 6, total: 18 }],
  leaveHistory: [
    { type: "Congé annuel", from: "2026-08-01", to: "2026-08-05", days: 5, status: "Approved", reason: "Vacances", appliedOn: "2026-07-10" },
  ],
};

describe("onglets Présences et Congés de la fiche employé", () => {
  beforeEach(() => setLocale("fr"));

  it("affiche les indicateurs et le journal de présence", () => {
    const wrapper = mount(EmployeeAttendanceTab, { props: { employee }, global });
    expect(wrapper.text()).toContain("92.3%");
    expect(wrapper.text()).toContain("08:02");
    expect(wrapper.find("tbody tr span").classes()).toContain("bg-warning-50");
  });

  it("montre le squelette pendant le chargement", () => {
    const wrapper = mount(EmployeeAttendanceTab, { props: { employee, loading: true }, global });
    expect(wrapper.find("[aria-busy=true]").exists()).toBe(true);
    expect(wrapper.text()).not.toContain("08:02");
  });

  it("affiche les soldes et l'historique des congés, ou l'état vide", () => {
    const wrapper = mount(EmployeeLeaveTab, { props: { employee }, global });
    expect(wrapper.text()).toContain("12.0");
    expect(wrapper.text()).toContain("Vacances");
    expect(wrapper.find('[style*="width: 33.3"]').exists()).toBe(true);

    const empty = mount(EmployeeLeaveTab, { props: { employee: { ...employee, leaveBalances: [], leaveHistory: [] } }, global });
    expect(empty.text()).not.toContain("12.0");
  });

  it("donne une couleur neutre aux statuts inconnus", () => {
    expect(statusBadge("Approved")).toContain("success");
    expect(statusBadge("???")).toBe("bg-neutral-100 text-neutral-600");
  });
});
