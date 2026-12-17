import { describe, expect, it } from "vitest";
import { validateAppointment } from "@/lib/appointments/validation";

describe("validateAppointment", () => {
  const now = new Date(2026, 11, 12, 9, 0);

  it.each([
    "0000-01-01",
    "2099-99-99",
    "2026-04-31",
    "2026-02-29",
    "2100-02-29",
  ])(
    "rejects non-existent calendar date %s",
    (date) => {
      expect(validateAppointment(1, date, "10:00", now)).toBe(
        "Укажите корректную дату."
      );
    }
  );

  it.each(["2028-02-29", "2400-02-29"])(
    "accepts valid leap day %s",
    (date) => {
      expect(validateAppointment(1, date, "10:00", now)).toBeNull();
    }
  );

  it.each(["24:00", "12:60", "25:61"])(
    "rejects out-of-range time %s even when the appointment is in the future",
    (time) => {
      expect(validateAppointment(1, "2099-12-31", time, now)).toBe(
        "Укажите корректное время."
      );
    }
  );

  it("accepts 23:59 on a future date", () => {
    expect(validateAppointment(1, "2099-12-31", "23:59", now)).toBeNull();
  });

  it("rejects a time that has passed today", () => {
    expect(validateAppointment(1, "2026-12-12", "08:59", now)).toBe(
      "Это время уже прошло."
    );
  });

  it("accepts a future time today", () => {
    expect(validateAppointment(1, "2026-12-12", "09:01", now)).toBeNull();
  });
});
