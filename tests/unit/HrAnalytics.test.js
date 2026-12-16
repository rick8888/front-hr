import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "../../src/i18n/index.js";
import HrAnalytics from "../../src/pages/reports/HrAnalytics.vue";
import { hrAnalyticsApi } from "../../src/pages/reports/services/hrAnalytics.api.service.js";

const workforce = {
  months: [
    { period: "2026-01", headcount: 2, hires: 0, exits: 0 },
    { period: "2026-02", headcount: 2, hires: 1, exits: 1 },
  ],
  headcount_start: 2,
  headcount_end: 2,
  hires: 1,
  exits: 1,
  average_headcount: 2,
  turnover_rate: 50,
  annualised_turnover_rate: 300,
  by_site: [{ label: "Lubumbashi", count: 1 }, { label: null, count: 1 }],
  by_department: [{ label: "Ventes", count: 2 }],
  by_contract: [],
};
const payroll = {
  months: [
    { period: "2026-01", payrolls: 2, gross: 4200000, net: 3360000, employer_charges: 546000, employer_cost: 4746000 },
    { period: "2026-02", payrolls: 2, gross: 4200000, net: 3360000, employer_charges: 546000, employer_cost: 4746000 },
  ],
  totals: { payrolls: 4, gross: 8400000, net: 6720000, employer_charges: 1092000, employer_cost: 9492000 },
  employees_paid: 3,
  average_monthly_cost: 2373000,
  paid_months: 2,
  by_site: [{ label: "Kinshasa", employees: 1, gross: 5600000, employer_charges: 728000, employer_cost: 6328000, average_monthly_cost: 3164000, share: 66.7 }],
  by_department: [],
};

beforeEach(() => {
  vi.restoreAllMocks();
  setLocale("fr");
});

describe("tableau de bord RH", () => {
  it("affiche effectif, turnover et coût par site, puis recharge en USD", async () => {
    const show = vi.spyOn(hrAnalyticsApi, "show").mockResolvedValue({ currency: "CDF", workforce, payroll, warnings: [] });
    const wrapper = mount(HrAnalytics);
    await flushPromises();

    expect(show).toHaveBeenCalledTimes(1);
    expect(show.mock.calls[0][0].currency).toBe("CDF");
    const text = wrapper.text();
    expect(text).toContain("Turnover");
    expect(text).toContain("50 %");
    expect(text).toContain("Sans site");
    expect(text).toContain("Kinshasa");
    expect(text).toContain("en millions de CDF");
    expect(text).toMatch(/9\s492\s000 CDF/);

    show.mockResolvedValue({ currency: "USD", workforce, payroll: null, warnings: ["Taux USD manquant"] });
    await wrapper.find("select").setValue("USD");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(show.mock.calls[1][0].currency).toBe("USD");
    expect(wrapper.text()).toContain("Taux USD manquant");
    expect(wrapper.text()).toContain("accès à la paie");
  });

  it("affiche l'erreur de l'API", async () => {
    vi.spyOn(hrAnalyticsApi, "show").mockRejectedValue({ response: { data: { message: "La période est limitée à 24 mois." } } });
    const wrapper = mount(HrAnalytics);
    await flushPromises();
    expect(wrapper.text()).toContain("La période est limitée à 24 mois.");
  });
});
