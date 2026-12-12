import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createClient,
  revalidatePath,
  insert,
  instrumentAction,
  captureFailure,
} = vi.hoisted(() => ({
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
  insert: vi.fn(),
  instrumentAction: vi.fn(),
  captureFailure: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/observability/appointment-actions", () => ({
  withMedCareActionInstrumentation: instrumentAction,
  captureSanitizedActionFailure: captureFailure,
}));

import { createAppointment } from "@/app/appointments/actions";

function makeClient() {
  const patientQuery = {
    select: vi.fn(() => patientQuery),
    eq: vi.fn(() => patientQuery),
    single: vi.fn(async () => ({ data: { role: "patient" }, error: null })),
  };
  const doctorQuery = {
    select: vi.fn(() => doctorQuery),
    eq: vi.fn(() => doctorQuery),
    maybeSingle: vi.fn(async () => ({ data: { id: 17 }, error: null })),
  };

  return {
    auth: {
      getClaims: vi.fn(async () => ({
        data: { claims: { sub: "patient-test-id" } },
        error: null,
      })),
    },
    from: vi.fn((table: string) => {
      if (table === "profiles") return patientQuery;
      if (table === "doctors") return doctorQuery;
      if (table === "appointments") return { insert };
      throw new Error(`Unexpected table: ${table}`);
    }),
  };
}

describe("acceptance: booking an appointment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    instrumentAction.mockImplementation(
      (_name: string, action: () => Promise<unknown>) => action()
    );
    insert.mockResolvedValue({ error: null });
    createClient.mockResolvedValue(makeClient());
  });

  it("creates a pending appointment for the patient and refreshes the list", async () => {
    const result = await createAppointment(17, "2099-12-31", "14:30");

    expect(result).toEqual({ success: "Вы успешно записаны к врачу." });
    expect(instrumentAction).toHaveBeenCalledWith(
      "appointments.create",
      expect.any(Function)
    );
    expect(insert).toHaveBeenCalledWith({
      patient_id: "patient-test-id",
      doctor_id: 17,
      appointment_date: "2099-12-31",
      appointment_time: "14:30",
      status: "pending",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/appointments");
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/appointments");
  });

  it("reports a slot conflict without claiming the appointment was created", async () => {
    insert.mockResolvedValue({ error: { code: "23505" } });

    const result = await createAppointment(17, "2099-12-31", "14:30");

    expect(result).toEqual({ error: "Это время уже занято. Выберите другое." });
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(captureFailure).not.toHaveBeenCalled();
  });

  it("reports unexpected action failures without returning internal details", async () => {
    createClient.mockRejectedValueOnce(
      new Error("internal database connection detail")
    );

    const result = await createAppointment(17, "2099-12-31", "14:30");

    expect(result).toEqual({
      error: "Не удалось создать запись. Попробуйте ещё раз.",
    });
    expect(captureFailure).toHaveBeenCalledWith("appointments.create");
    expect(JSON.stringify(result)).not.toContain("internal database");
  });
});
