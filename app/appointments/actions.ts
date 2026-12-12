
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  captureSanitizedActionFailure,
  withMedCareActionInstrumentation,
} from "@/lib/observability/appointment-actions";

type ActionResult = {
  success?: string;
  error?: string;
};

async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) {
    throw new Error("Необходимо войти в аккаунт.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (profileError || !profile) {
    throw new Error("Не удалось определить роль пользователя.");
  }

  return { supabase, userId, role: profile.role as string };
}

function validateAppointment(
  doctorId: number,
  date: string,
  time: string
): string | null {
  if (!Number.isSafeInteger(doctorId) || doctorId <= 0) {
    return "Выберите врача.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Укажите корректную дату.";
  }

  if (!/^\d{2}:\d{2}$/.test(time)) {
    return "Укажите корректное время.";
  }

  const today = new Date();
  const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  if (date < localToday) {
    return "Нельзя записаться на прошедшую дату.";
  }

  if (date === localToday) {
    const [hours, minutes] = time.split(":").map(Number);
    if (hours > 23 || minutes > 59) {
      return "Укажите корректное время.";
    }

    if (
      hours < today.getHours() ||
      (hours === today.getHours() && minutes <= today.getMinutes())
    ) {
      return "Это время уже прошло.";
    }
  }

  return null;
}

async function createAppointmentImplementation(
  doctorId: number,
  date: string,
  time: string
): Promise<ActionResult> {
  try {
    const { supabase, userId, role } = await requireUser();

    if (role !== "patient") {
      return { error: "Записаться может только пациент." };
    }

    const validationError = validateAppointment(doctorId, date, time);
    if (validationError) return { error: validationError };

    const { data: doctor, error: doctorError } = await supabase
      .from("doctors")
      .select("id")
      .eq("id", doctorId)
      .maybeSingle();

    if (doctorError || !doctor) {
      return { error: "Выбранный врач не найден." };
    }

    const { error } = await supabase.from("appointments").insert({
      patient_id: userId,
      doctor_id: doctorId,
      appointment_date: date,
      appointment_time: time,
      status: "pending",
    });

    if (error) {
      if (error.code === "23505") {
        return { error: "Это время уже занято. Выберите другое." };
      }
      if (error.code === "42501") {
        return { error: "Недостаточно прав для создания записи." };
      }
      if (error.message.includes("Дата приёма")) {
        return { error: "Нельзя записаться на прошедшую дату." };
      }
      if (error.message.includes("Время приёма")) {
        return { error: "Выбранное время уже прошло." };
      }

      captureSanitizedActionFailure("appointments.create");
      return { error: "Не удалось создать запись. Попробуйте ещё раз." };
    }

    revalidatePath("/appointments");
    revalidatePath("/dashboard");
    revalidatePath("/admin/appointments");

    return { success: "Вы успешно записаны к врачу." };
  } catch (error) {
    if (error instanceof Error && error.message === "Необходимо войти в аккаунт.") {
      return { error: error.message };
    }
    captureSanitizedActionFailure("appointments.create");
    return {
      error: "Не удалось создать запись. Попробуйте ещё раз.",
    };
  }
}

export async function createAppointment(
  doctorId: number,
  date: string,
  time: string
): Promise<ActionResult> {
  return withMedCareActionInstrumentation("appointments.create", () =>
    createAppointmentImplementation(doctorId, date, time)
  );
}

async function cancelAppointmentImplementation(
  appointmentId: number
): Promise<ActionResult> {
  try {
    const { supabase, userId, role } = await requireUser();

    if (role !== "patient") {
      return { error: "Отменить запись может только пациент." };
    }

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
      return { error: "Некорректный номер записи." };
    }

    const { data, error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", appointmentId)
      .eq("patient_id", userId)
      .eq("status", "pending")
      .select("id");

    if (error) {
      captureSanitizedActionFailure("appointments.cancel");
      return { error: "Не удалось отменить запись." };
    }

    if (!data?.length) {
      return {
        error: "Запись не найдена или её уже нельзя отменить.",
      };
    }

    revalidatePath("/appointments");
    revalidatePath("/admin/appointments");

    return { success: "Запись отменена." };
  } catch (error) {
    if (error instanceof Error && error.message === "Необходимо войти в аккаунт.") {
      return { error: error.message };
    }
    captureSanitizedActionFailure("appointments.cancel");
    return {
      error: "Не удалось отменить запись.",
    };
  }
}

export async function cancelAppointment(
  appointmentId: number
): Promise<ActionResult> {
  return withMedCareActionInstrumentation("appointments.cancel", () =>
    cancelAppointmentImplementation(appointmentId)
  );
}

async function deleteAppointmentImplementation(
  appointmentId: number
): Promise<ActionResult> {
  try {
    const { supabase, userId, role } = await requireUser();

    if (role !== "patient") {
      return { error: "Удалить запись может только пациент." };
    }

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
      return { error: "Некорректный номер записи." };
    }

    const { data, error } = await supabase
      .from("appointments")
      .delete()
      .eq("id", appointmentId)
      .eq("patient_id", userId)
      .eq("status", "cancelled")
      .select("id");

    if (error) {
      captureSanitizedActionFailure("appointments.delete");
      return { error: "Не удалось удалить запись." };
    }

    if (!data?.length) {
      return {
        error: "Удалить можно только собственную отменённую запись.",
      };
    }

    revalidatePath("/appointments");
    revalidatePath("/admin/appointments");

    return { success: "Запись удалена." };
  } catch (error) {
    if (error instanceof Error && error.message === "Необходимо войти в аккаунт.") {
      return { error: error.message };
    }
    captureSanitizedActionFailure("appointments.delete");
    return {
      error: "Не удалось удалить запись.",
    };
  }
}

export async function deleteAppointment(
  appointmentId: number
): Promise<ActionResult> {
  return withMedCareActionInstrumentation("appointments.delete", () =>
    deleteAppointmentImplementation(appointmentId)
  );
}

async function updateAppointmentStatusImplementation(
  appointmentId: number,
  status: string
): Promise<ActionResult> {
  try {
    const { supabase, role } = await requireUser();

    if (role !== "admin") {
      return { error: "Недостаточно прав для изменения записи." };
    }

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
      return { error: "Некорректный номер записи." };
    }

    const allowedStatuses = [
      "pending",
      "confirmed",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return { error: "Недопустимый статус записи." };
    }

    const { data, error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", appointmentId)
      .select("id");

    if (error) {
      captureSanitizedActionFailure("appointments.update-status");
      return { error: "Не удалось изменить статус записи." };
    }

    if (!data?.length) {
      return { error: "Запись не найдена или изменение запрещено." };
    }

    revalidatePath("/admin/appointments");
    revalidatePath("/appointments");

    return { success: "Статус записи обновлён." };
  } catch (error) {
    if (error instanceof Error && error.message === "Необходимо войти в аккаунт.") {
      return { error: error.message };
    }
    captureSanitizedActionFailure("appointments.update-status");
    return {
      error: "Не удалось изменить статус записи.",
    };
  }
}

export async function updateAppointmentStatus(
  appointmentId: number,
  status: string
): Promise<ActionResult> {
  return withMedCareActionInstrumentation("appointments.update-status", () =>
    updateAppointmentStatusImplementation(appointmentId, status)
  );
}
