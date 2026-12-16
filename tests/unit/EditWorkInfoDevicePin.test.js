import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EditWorkInfoModal from "../../src/components/employee/EditWorkInfoModal.vue";
import { employeesApiService } from "../../src/pages/employees/services/employees.api.service.js";
import { useEditWorkInfo } from "../../src/pages/employees/composables/useEditWorkInfo.js";
import { setLocale } from "../../src/i18n/index.js";

const employee = {
  id: 7, designation: "Caissier", role: "employee", department: "Ventes", team: "Gombe", shiftId: 1,
  reportingManager: "Alice", joinDate: "2026-01-05", attendanceType: "open", devicePin: "42",
};

const ModalStub = { template: "<div><slot /><slot name='footer' /></div>" };

function mountModal(props) {
  return mount(EditWorkInfoModal, {
    props: { modelValue: true, employee, ...props },
    global: { stubs: { Modal: ModalStub } },
  });
}

describe("code pointeuse dans la modification d'un employé", () => {
  beforeEach(() => setLocale("fr"));

  it("RH : le code est affiché et transmis, vide = effacé", async () => {
    const update = vi.spyOn(employeesApiService, "update").mockResolvedValue({ id: 7 });
    const wrapper = mountModal({ canEditDevicePin: true });
    const input = wrapper.find("[data-testid=device-pin]");
    expect(input.element.value).toBe("42");

    await input.setValue(" ");
    await wrapper.find("form").trigger("submit");
    await useEditWorkInfo().save(7, wrapper.emitted("save")[0][0]);
    expect(update.mock.calls[0][1]).toHaveProperty("device_pin", null);
    update.mockRestore();
  });

  it("chef d'équipe : le code n'est ni affiché ni transmis", async () => {
    const update = vi.spyOn(employeesApiService, "update").mockResolvedValue({ id: 7 });
    const wrapper = mountModal({ canEditDevicePin: false });
    expect(wrapper.find("[data-testid=device-pin]").exists()).toBe(false);

    await wrapper.find("form").trigger("submit");
    await useEditWorkInfo().save(7, wrapper.emitted("save")[0][0]);
    expect(update.mock.calls[0][1]).not.toHaveProperty("device_pin");
    update.mockRestore();
  });

  it("site d'affectation : site actuel proposé même désactivé, puis changé", async () => {
    const update = vi.spyOn(employeesApiService, "update").mockResolvedValue({ id: 7 });
    const wrapper = mountModal({
      canEditDevicePin: true,
      employee: { ...employee, siteId: 9, siteName: "Ancien site" },
      sites: [{ id: 3, name: "Lubumbashi" }],
    });
    const select = wrapper.find("[data-testid=site]");
    expect(select.element.value).toBe("9");
    expect(select.text()).toContain("Ancien site");

    await select.setValue("3");
    await wrapper.find("form").trigger("submit");
    await useEditWorkInfo().save(7, wrapper.emitted("save")[0][0]);
    expect(update.mock.calls[0][1]).toHaveProperty("site_id", 3);
    update.mockRestore();
  });
});
