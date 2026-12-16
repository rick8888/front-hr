import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SettingsApiPanel from "../../src/pages/settings/components/SettingsApiPanel.vue";
import { integrationsApi } from "../../src/pages/settings/services/integrations.api.service.js";

const overview = (keys = [], webhooks = []) => ({
  scopes: { "employees.read": "Lire les salariés", "payroll.read": "Lire les bulletins validés et payés" },
  events: { "employee.created": "Salarié créé", "payroll.validated": "Bulletin validé" },
  keys,
  webhooks,
});

beforeEach(() => vi.restoreAllMocks());

describe("API et webhooks", () => {
  it("crée une clé et n'affiche le jeton qu'une fois", async () => {
    vi.spyOn(integrationsApi, "overview")
      .mockResolvedValueOnce(overview())
      .mockResolvedValue(overview([{ id: 1, name: "ERP Odoo", prefix: "sirh_abcdefg", scopes: ["employees.read"], is_active: true, last_used_at: null }]));
    const create = vi.spyOn(integrationsApi, "createKey").mockResolvedValue({ key: { id: 1, name: "ERP Odoo" }, token: "sirh_SECRET" });
    const wrapper = mount(SettingsApiPanel);
    await flushPromises();

    await wrapper.find("input[maxlength='80']").setValue("ERP Odoo");
    await wrapper.find("input[value='employees.read']").setValue(true);
    await wrapper.findAll("form")[0].trigger("submit");
    await flushPromises();

    expect(create).toHaveBeenCalledWith({ name: "ERP Odoo", scopes: ["employees.read"] });
    expect(wrapper.text()).toContain("sirh_SECRET");
    expect(wrapper.text()).toContain("elle ne sera plus affichée");
    expect(wrapper.text()).toContain("jamais utilisée");
  });

  it("ajoute un webhook, le teste et affiche le résultat", async () => {
    const hook = { id: 4, url: "https://erp.example.cd/hooks", events: ["payroll.validated"], is_active: true, last_delivery: null };
    vi.spyOn(integrationsApi, "overview")
      .mockResolvedValueOnce(overview())
      .mockResolvedValueOnce(overview([], [hook]))
      .mockResolvedValue(overview([], [{ ...hook, last_delivery: { status: "failed", event: "ping", response_code: 503 } }]));
    vi.spyOn(integrationsApi, "createWebhook").mockResolvedValue({ webhook: hook, secret: "whsec_X" });
    vi.spyOn(integrationsApi, "ping").mockResolvedValue({ status: "failed" });
    vi.spyOn(integrationsApi, "deliveries").mockResolvedValue([{ id: 9, created_at: "2026-12-16T10:00:00Z", event: "ping", status: "failed", response_code: 503, attempts: 1 }]);
    const wrapper = mount(SettingsApiPanel);
    await flushPromises();

    await wrapper.find("input[type=url]").setValue("https://erp.example.cd/hooks");
    await wrapper.find("input[value='payroll.validated']").setValue(true);
    await wrapper.findAll("form")[1].trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("whsec_X");

    await wrapper.findAll("button").find((b) => b.text() === "Tester").trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain("Échec — ping");
    expect(wrapper.text()).toContain("(HTTP 503)");
  });
});
