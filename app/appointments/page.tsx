
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppointmentsManager from "./appointments-manager";
import { matchesSpecialty } from "@/lib/llm/specialties";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const specialtyParam = (await searchParams).specialty;
  const specialtyFilter =
    typeof specialtyParam === "string" ? specialtyParam.trim().slice(0, 100) : "";

  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  const userId = authData?.claims?.sub;

  if (authError || !userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect("/admin/appointments");

  const { data: doctors, error: doctorsError } = await supabase
    .from("doctors")
    .select("id, full_name, specialty, experience_years, rating, price, clinic")
    .order("full_name");

  const { data: appointments, error: appointmentsError } = await supabase
    .from("appointments")
    .select("id, doctor_id, appointment_date, appointment_time, status")
    .eq("patient_id", userId)
    .order("appointment_date", { ascending: false });

  const doctorNames = new Map(
    (doctors ?? []).map((doctor) => [doctor.id, doctor.full_name])
  );

  const doctorSpecialties = new Map(
    (doctors ?? []).map((doctor) => [doctor.id, doctor.specialty])
  );

  // Фильтр из AI-ассистента: ?specialty=<специализация>. Запись не меняется.
  const matchingDoctors = specialtyFilter
    ? (doctors ?? []).filter((doctor) => matchesSpecialty(doctor.specialty, specialtyFilter))
    : doctors ?? [];
  const shownDoctors = matchingDoctors.length > 0 ? matchingDoctors : doctors ?? [];

  const patientAppointments = (appointments ?? []).map((appointment) => ({
    ...appointment,
    doctor_name: doctorNames.get(appointment.doctor_id) ?? "Врач",
    doctor_specialty: doctorSpecialties.get(appointment.doctor_id) ?? "",
  }));

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-600">MedCare</p>
          <h1 className="mt-2 text-3xl font-semibold">Мои записи</h1>
          <p className="mt-2 text-gray-500">
            Выберите специалиста и запишитесь на приём.
          </p>
        </div>
        <a href="/dashboard" className="rounded-lg border px-4 py-2 text-sm">
          Личный кабинет
        </a>
      </div>

      {(doctorsError || appointmentsError) && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
          Не удалось загрузить данные. Обновите страницу.
        </p>
      )}

      {specialtyFilter && !doctorsError && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-blue-50 p-4 text-sm">
          <p>
            {matchingDoctors.length > 0
              ? `Показаны врачи по специализации «${specialtyFilter}»: ${matchingDoctors.length}.`
              : `Врачей по специализации «${specialtyFilter}» пока нет. Показаны все врачи.`}
          </p>
          <a href="/appointments" className="font-medium text-blue-700 underline">
            Показать всех врачей
          </a>
        </div>
      )}

      <AppointmentsManager
        doctors={shownDoctors}
        appointments={patientAppointments}
        loadError={doctorsError || appointmentsError ? "Ошибка загрузки данных." : null}
      />
    </main>
  );
}