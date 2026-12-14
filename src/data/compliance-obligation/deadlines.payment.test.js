import { describe, expect, it } from "vitest";
import { applyPaymentStatusToDeadlines } from "./deadlines.js";

describe("applyPaymentStatusToDeadlines", () => {
  it("marks overdue deadlines as paid when report payment is paid", () => {
    const deadlines = [
      {
        code: "IPR_DECL",
        reference_period_label: "octobre 2026",
        status: "overdue",
        days_until: -4,
      },
      {
        code: "CNSS_RDC_DECL",
        reference_period_label: "octobre 2026",
        status: "overdue",
        days_until: -4,
      },
    ];

    const report = [
      {
        code: "IPR_DECL",
        reference_period_label: "octobre 2026",
        payment: { status: "paid", is_paid: true },
      },
    ];

    const result = applyPaymentStatusToDeadlines(deadlines, report);

    expect(result[0].status).toBe("paid");
    expect(result[0].calendar_status).toBe("overdue");
    expect(result[1].status).toBe("overdue");
  });

  it("keeps overdue when payment is unpaid", () => {
    const deadlines = [
      {
        code: "IPR_DECL",
        reference_period_label: "octobre 2026",
        status: "overdue",
      },
    ];
    const report = [
      {
        code: "IPR_DECL",
        reference_period_label: "octobre 2026",
        payment: { status: "unpaid", is_paid: false },
      },
    ];

    expect(applyPaymentStatusToDeadlines(deadlines, report)[0].status).toBe("overdue");
  });

  it("matches paid status via due_date when labels differ by casing", () => {
    const deadlines = [
      {
        code: "CNSS_RDC_DECL",
        reference_period_label: "octobre 2026",
        due_date: "2026-11-15",
        status: "overdue",
      },
    ];
    const report = [
      {
        code: "CNSS_RDC_DECL",
        reference_period_label: "Octobre 2026",
        due_date: "2026-11-15",
        payment: { status: "paid", is_paid: true },
      },
    ];

    expect(applyPaymentStatusToDeadlines(deadlines, report)[0].status).toBe("paid");
  });
});
