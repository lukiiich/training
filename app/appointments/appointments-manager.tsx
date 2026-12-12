
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  cancelAppointment,
  deleteAppointment,
} from "./actions";

type Doctor = {
  id: number;
  full_name: string;
  specialty: string;
  experience_years: number;
  rating: number;
  price: number;
  clinic: string;
};

type Appointment = {
  id: number;
  doctor_id: number;
  appointment_date: string;
  appointment_time: string;
  status: string;
  doctor_name: string;
  doctor_specialty: string;
};

const statuses: Record<string, string> = {
  pending: "Ожидает подтверждения",
  confirmed: "Подтверждена",
  completed: "Завершена",
  cancelled: "Отменена",
};

export default function AppointmentsManager({
  doctors,
  appointments,
  loadError,
}: {
  doctors: Doctor[];
  appointments: Appointment[];
  loadError: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    startTransition(async () => {
      const result = await createAppointment(
        Number(doctorId),
        date,
        time
      );

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.success ?? "Запись создана.");
      setDoctorId("");
      setDate("");
      setTime("");
      router.refresh();
    });
  }

  function handleCancel(id: number) {
    if (!window.confirm("Вы действительно хотите отменить запись?")) {
      return;
    }

    setMessage("");
    setError("");

    startTransition(async () => {
      const result = await cancelAppointment(id);

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.success ?? "Запись отменена.");
      router.refresh();
    });
  }

  function handleDelete(id: number) {
    if (
      !window.confirm(
        "Удалить отменённую запись без возможности восстановления?"
      )
    ) {
      return;
    }

    setMessage("");
    setError("");

    startTransition(async () => {
      const result = await deleteAppointment(id);

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.success ?? "Запись удалена.");
      router.refresh();
    });
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="rounded-xl border bg-white p-6">
        <h2 className="text-xl font-semibold">Записаться к врачу</h2>

        {doctors.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            Пока нет доступных врачей. Попробуйте позже.
          </p>
        ) : (
          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <label className="block text-sm">
              Специалист
              <select
                required
                value={doctorId}
                onChange={(event) => setDoctorId(event.target.value)}
                className="mt-1 w-full rounded-lg border bg-white p-3"
              >
                <option value="">Выберите врача</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.full_name} — {doctor.specialty}
                  </option>
                ))}
              </select>
            </label>

            {doctorId && (() => {
              const doctor = doctors.find(
                (item) => item.id === Number(doctorId)
              );

              return doctor ? (
                <div className="rounded-lg bg-gray-50 p-3 text-sm">
                  <p className="font-medium">{doctor.clinic}</p>
                  <p className="mt-1 text-gray-500">
                    Стаж: {doctor.experience_years} лет · Рейтинг: {doctor.rating}
                  </p>
                  <p className="mt-1 font-medium">
                    {Number(doctor.price).toLocaleString("ru-RU")} ₽
                  </p>
                </div>
              ) : null;
            })()}

            <label className="block text-sm">
              Дата приёма
              <input
                type="date"
                required
                min={new Date().toLocaleDateString("en-CA")}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
              />
            </label>

            <label className="block text-sm">
              Время приёма
              <input
                type="time"
                required
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="text-sm text-green-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={isPending || !doctorId || !date || !time}
              className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white disabled:opacity-50"
            >
              {isPending ? "Обработка..." : "Записаться"}
            </button>
          </form>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold">История записей</h2>

        {loadError ? (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-4 text-red-700">
            {loadError}
          </p>
        ) : appointments.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">У вас пока нет записей</p>
            <p className="mt-2 text-sm text-gray-500">
              Выберите врача и запишитесь на первый приём.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {appointments.map((appointment) => (
              <article
                key={appointment.id}
                className="rounded-xl border bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      {appointment.doctor_name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {appointment.doctor_specialty}
                    </p>

                    <p className="mt-3 text-sm">
                      {new Date(
                        `${appointment.appointment_date}T00:00:00`
                      ).toLocaleDateString("ru-RU")}
                      {" · "}
                      {appointment.appointment_time.slice(0, 5)}
                    </p>

                    <p className="mt-2 text-sm font-medium">
                      Статус: {statuses[appointment.status] ?? appointment.status}
                    </p>
                  </div>

                  {appointment.status === "pending" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleCancel(appointment.id)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 disabled:opacity-50"
                    >
                      Отменить запись
                    </button>
                  )}

                  {appointment.status === "cancelled" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(appointment.id)}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 disabled:opacity-50"
                    >
                      Удалить запись
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}