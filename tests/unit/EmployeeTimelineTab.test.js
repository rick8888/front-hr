import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it } from "vitest";
import EmployeeTimelineTab from "../../src/components/employee/view/EmployeeTimelineTab.vue";
import { setLocale } from "../../src/i18n/index.js";

const events = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  title: `Événement ${i + 1}`,
  date: `0${i + 1}/12/2026`,
  category: i < 2 ? "payroll" : "status",
}));

describe("EmployeeTimelineTab", () => {
  beforeEach(() => setLocale("fr"));

  it("pagine par 5 et navigue entre les pages", async () => {
    const wrapper = mount(EmployeeTimelineTab, { props: { events } });
    expect(wrapper.findAll("ol li")).toHaveLength(5);

    const next = wrapper.findAll("nav button").at(-1);
    await next.trigger("click");
    expect(wrapper.findAll("ol li")).toHaveLength(2);
    expect(wrapper.text()).toContain("Événement 7");
  });

  it("filtre par catégorie et revient à la première page", async () => {
    const wrapper = mount(EmployeeTimelineTab, { props: { events } });
    await wrapper.findAll("nav button").at(-1).trigger("click");

    const payrollFilter = wrapper.findAll("button").find((b) => b.text() === "Paie" || b.text() === "Payroll");
    expect(payrollFilter, "filtre Paie présent").toBeTruthy();
    await payrollFilter.trigger("click");

    expect(wrapper.findAll("ol li")).toHaveLength(2);
    expect(wrapper.find("nav").exists()).toBe(false);
  });

  it("affiche le squelette pendant le chargement puis l'état vide", async () => {
    const wrapper = mount(EmployeeTimelineTab, { props: { events: [], loading: true } });
    expect(wrapper.find("[aria-busy=true]").exists()).toBe(true);

    await wrapper.setProps({ loading: false });
    expect(wrapper.find("[aria-busy=true]").exists()).toBe(false);
    expect(wrapper.find("ol").exists()).toBe(false);
  });
});
