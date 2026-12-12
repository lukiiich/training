import { describe, expect, it } from "vitest";
import { validateAppointment } from "@/lib/appointments/validation";

describe("validateAppointment", () => {
  const now = new Date(2026, 11, 12, 9, 0);

  it("rejects an out-of-range time even when the appointment is in the future", () => {
    expect(validateAppointment(1, "2099-12-31", "25:61", now)).toBe(
      "Укажите корректное время."
    );
  });
});
