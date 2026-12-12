
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppointmentsAdminManager from "./appointments-admin-manager";

export default async function AdminAppointmentsPage() {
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

  if (profile?.role !== "admin") redirect("/dashboard");

  const { data: appointments, error } = await supabase
    .from("appointments")
    .select("id, patient_id, doctor_id, appointment_date, appointment_time, status")
    .order("appointment_date", { ascending: true });

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="text-3xl font-semibold">Управление записями</h1>
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
          Не удалось загрузить записи. Проверьте подключение к базе данных.
        </p>
      </main>
    );
  }

  const patientIds = [...new Set((appointments ?? []).map((item) => item.patient_id))];
  const doctorIds = [...new Set((appointments ?? []).map((item) => item.doctor_id))];

  const [{ data: patients }, { data: doctors }] = await Promise.all([
    patientIds.length
      ? supabase.from("profiles").select("id, full_name").in("id", patientIds)
      : Promise.resolve({ data: [] }),
    doctorIds.length
      ? supabase.from("doctors").select("id, full_name, specialty").in("id", doctorIds)
      : Promise.resolve({ data: [] }),
  ]);

  const patientMap = new Map(
    (patients ?? []).map((patient) => [patient.id, patient.full_name])
  );
  const doctorMap = new Map(
    (doctors ?? []).map((doctor) => [
      doctor.id,
      { name: doctor.full_name, specialty: doctor.specialty },
    ])
  );

  const rows = (appointments ?? []).map((appointment) => ({
    ...appointment,
    patient_name: patientMap.get(appointment.patient_id) ?? "Пациент",
    doctor_name: doctorMap.get(appointment.doctor_id)?.name ?? "Врач",
    doctor_specialty: doctorMap.get(appointment.doctor_id)?.specialty ?? "",
  }));

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-600">MedCare · Администратор</p>
          <h1 className="mt-2 text-3xl font-semibold">Управление записями</h1>
          <p className="mt-2 text-gray-500">
            Просмотр записей пациентов и управление их статусами.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/admin/doctors" className="rounded-lg border px-4 py-2 text-sm">
            Врачи
          </a>
          <a href="/dashboard" className="rounded-lg border px-4 py-2 text-sm">
            Кабинет
          </a>
        </div>
      </div>

      <AppointmentsAdminManager appointments={rows} />
    </main>
  );
}
