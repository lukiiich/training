
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  captureSanitizedActionFailure,
  withMedCareActionInstrumentation,
} from "@/lib/observability/appointment-actions";

type DoctorInput = {
  full_name: string;
  specialty: string;
  experience_years: number;
  rating: number;
  price: number;
  clinic: string;
};

type ActionResult = {
  success?: string;
  error?: string;
};

async function requireAdmin() {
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

  if (profileError || profile?.role !== "admin") {
    throw new Error("Недостаточно прав для этого действия.");
  }

  return supabase;
}

function validateDoctor(input: DoctorInput): string | null {
  if (
    !input.full_name.trim() ||
    !input.specialty.trim() ||
    !input.clinic.trim()
  ) {
    return "Заполните ФИО, специализацию и клинику.";
  }

  if (
    input.full_name.trim().length > 150 ||
    input.specialty.trim().length > 100 ||
    input.clinic.trim().length > 200
  ) {
    return "Слишком длинное значение одного из полей.";
  }

  if (
    !Number.isInteger(input.experience_years) ||
    input.experience_years < 0
  ) {
    return "Стаж должен быть целым неотрицательным числом.";
  }

  if (
    !Number.isFinite(input.rating) ||
    input.rating < 0 ||
    input.rating > 5
  ) {
    return "Рейтинг должен быть от 0 до 5.";
  }

  if (!Number.isFinite(input.price) || input.price < 0) {
    return "Стоимость должна быть неотрицательным числом.";
  }

  if (Math.round(input.rating * 10) !== input.rating * 10) {
    return "Рейтинг должен содержать не более одного знака после запятой.";
  }

  return null;
}

function parseDoctor(formData: FormData): DoctorInput {
  return {
    full_name: String(formData.get("full_name") ?? ""),
    specialty: String(formData.get("specialty") ?? ""),
    clinic: String(formData.get("clinic") ?? ""),
    experience_years: Number(formData.get("experience_years")),
    rating: Number(formData.get("rating")),
    price: Number(formData.get("price")),
  };
}

async function createDoctorImplementation(
  formData: FormData
): Promise<ActionResult> {
  try {
    const supabase = await requireAdmin();
    const doctor = parseDoctor(formData);
    const validationError = validateDoctor(doctor);

    if (validationError) return { error: validationError };

    const { error } = await supabase.from("doctors").insert({
      ...doctor,
      full_name: doctor.full_name.trim(),
      specialty: doctor.specialty.trim(),
      clinic: doctor.clinic.trim(),
    });

    if (error) {
      captureSanitizedActionFailure("admin.doctors.create");
      return { error: "Не удалось добавить врача. Проверьте данные и права доступа." };
    }

    revalidatePath("/admin/doctors");
    return { success: "Врач успешно добавлен." };
  } catch (error) {
    if (
      error instanceof Error &&
      ["Необходимо войти в аккаунт.", "Недостаточно прав для этого действия."].includes(error.message)
    ) {
      return { error: error.message };
    }
    captureSanitizedActionFailure("admin.doctors.create");
    return {
      error: "Не удалось добавить врача. Попробуйте ещё раз.",
    };
  }
}

export async function createDoctor(
  formData: FormData
): Promise<ActionResult> {
  return withMedCareActionInstrumentation("admin.doctors.create", () =>
    createDoctorImplementation(formData)
  );
}

async function updateDoctorImplementation(
  id: number,
  formData: FormData
): Promise<ActionResult> {
  try {
    const supabase = await requireAdmin();

    if (!Number.isSafeInteger(id) || id <= 0) {
      return { error: "Некорректный ID врача." };
    }

    const doctor = parseDoctor(formData);
    const validationError = validateDoctor(doctor);

    if (validationError) return { error: validationError };

    const { data, error } = await supabase
      .from("doctors")
      .update({
        ...doctor,
        full_name: doctor.full_name.trim(),
        specialty: doctor.specialty.trim(),
        clinic: doctor.clinic.trim(),
      })
      .eq("id", id)
      .select("id");

    if (error) {
      captureSanitizedActionFailure("admin.doctors.update");
      return { error: "Не удалось обновить данные врача." };
    }
    if (!data?.length) return { error: "Врач не найден или изменение запрещено." };

    revalidatePath("/admin/doctors");
    return { success: "Данные врача обновлены." };
  } catch (error) {
    if (
      error instanceof Error &&
      ["Необходимо войти в аккаунт.", "Недостаточно прав для этого действия."].includes(error.message)
    ) {
      return { error: error.message };
    }
    captureSanitizedActionFailure("admin.doctors.update");
    return {
      error: "Не удалось обновить данные врача. Попробуйте ещё раз.",
    };
  }
}

export async function updateDoctor(
  id: number,
  formData: FormData
): Promise<ActionResult> {
  return withMedCareActionInstrumentation("admin.doctors.update", () =>
    updateDoctorImplementation(id, formData)
  );
}

async function deleteDoctorImplementation(id: number): Promise<ActionResult> {
  try {
    const supabase = await requireAdmin();

    if (!Number.isSafeInteger(id) || id <= 0) {
      return { error: "Некорректный ID врача." };
    }

    const { data, error } = await supabase
      .from("doctors")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) {
      return {
        error: "Не удалось удалить врача. Возможно, на него существуют записи на приём.",
      };
    }

    if (!data?.length) return { error: "Врач не найден или удаление запрещено." };

    revalidatePath("/admin/doctors");
    return { success: "Врач удалён." };
  } catch (error) {
    if (
      error instanceof Error &&
      ["Необходимо войти в аккаунт.", "Недостаточно прав для этого действия."].includes(error.message)
    ) {
      return { error: error.message };
    }
    captureSanitizedActionFailure("admin.doctors.delete");
    return {
      error: "Не удалось удалить врача. Попробуйте ещё раз.",
    };
  }
}

export async function deleteDoctor(id: number): Promise<ActionResult> {
  return withMedCareActionInstrumentation("admin.doctors.delete", () =>
    deleteDoctorImplementation(id)
  );
}
