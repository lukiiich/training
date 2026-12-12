
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateAppointmentStatus } from "@/app/appointments/actions";

type Appointment = {
  id: number;
  patient_id: string;
  doctor_id: number;
  appointment_date: string;
  appointment_time: string;
  status: string;
  patient_name: string;
  doctor_name: string;
  doctor_specialty: string;
};

const statuses: Record<string, string> = {
  pending: "Ожидает подтверждения",
  confirmed: "Подтверждена",
  completed: "Завершена",
  cancelled: "Отменена",
};

export default function AppointmentsAdminManager({
  appointments,
}: {
  appointments: Appointment[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function changeStatus(id: number, status: string) {
    setMessage("");
    setError("");

    startTransition(async () => {
      const result = await updateAppointmentStatus(id, status);

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.success ?? "Статус обновлён.");
      router.refresh();
    });
  }

  return (
    <section className="mt-8">
      <h2 className="mb-5 text-xl font-semibold">
        Все записи <span className="text-gray-400">({appointments.length})</span>
      </h2>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 rounded-lg bg-green-50 p-4 text-green-700">
          {message}
        </p>
      )}

      {appointments.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">Записей пока нет</p>
          <p className="mt-2 text-sm text-gray-500">
            Когда пациенты начнут записываться, они появятся здесь.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((appointment) => (
            <article key={appointment.id} className="rounded-xl border bg-white p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <p className="text-xs text-gray-400">Запись №{appointment.id}</p>
                  <h3 className="mt-1 font-semibold">{appointment.patient_name}</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    {appointment.doctor_name} · {appointment.doctor_specialty}
                  </p>
                  <p className="mt-2 text-sm">
                    {new Date(`${appointment.appointment_date}T00:00:00`).toLocaleDateString("ru-RU")}
                    {" · "}
                    {appointment.appointment_time.slice(0, 5)}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Текущий статус: {statuses[appointment.status] ?? appointment.status}
                  </p>
                </div>

                <label className="block text-sm md:min-w-64">
                  Изменить статус
                  <select
                    value={appointment.status}
                    disabled={isPending}
                    onChange={(event) => changeStatus(appointment.id, event.target.value)}
                    className="mt-1 w-full rounded-lg border bg-white p-3 disabled:opacity-50"
                  >
                    {Object.entries(statuses).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
