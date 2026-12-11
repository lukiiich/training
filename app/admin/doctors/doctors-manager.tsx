
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createDoctor,
  updateDoctor,
  deleteDoctor,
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

const emptyForm = {
  full_name: "",
  specialty: "",
  experience_years: "0",
  rating: "0",
  price: "",
  clinic: "",
};

export default function DoctorsManager({
  doctors,
  loadError,
}: {
  doctors: Doctor[];
  loadError: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function changeField(name: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function startEdit(doctor: Doctor) {
    setEditingId(doctor.id);
    setForm({
      full_name: doctor.full_name,
      specialty: doctor.specialty,
      experience_years: String(doctor.experience_years),
      rating: String(doctor.rating),
      price: String(doctor.price),
      clinic: doctor.clinic,
    });
    setMessage("");
    setError("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = editingId !== null
        ? await updateDoctor(editingId, formData)
        : await createDoctor(formData);

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.success ?? "Изменения сохранены.");
      resetForm();
      router.refresh();
    });
  }

  function handleDelete(id: number) {
    if (!window.confirm("Удалить этого врача?")) return;

    setMessage("");
    setError("");

    startTransition(async () => {
      const result = await deleteDoctor(id);

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.success ?? "Врач удалён.");
      if (editingId === id) resetForm();
      router.refresh();
    });
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <section className="rounded-xl border bg-white p-6">
        <h2 className="text-xl font-semibold">
          {editingId ? "Редактирование врача" : "Добавить врача"}
        </h2>

        <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm">
            ФИО врача
            <input
              name="full_name"
              required
              maxLength={150}
              value={form.full_name}
              onChange={(e) => changeField("full_name", e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>

          <label className="block text-sm">
            Специализация
            <input
              name="specialty"
              required
              maxLength={100}
              value={form.specialty}
              onChange={(e) => changeField("specialty", e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>

          <label className="block text-sm">
            Клиника
            <input
              name="clinic"
              required
              maxLength={200}
              value={form.clinic}
              onChange={(e) => changeField("clinic", e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Стаж (лет)
              <input
                name="experience_years"
                type="number"
                min="0"
                step="1"
                required
                value={form.experience_years}
                onChange={(e) => changeField("experience_years", e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
              />
            </label>

            <label className="block text-sm">
              Рейтинг
              <input
                name="rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                required
                value={form.rating}
                onChange={(e) => changeField("rating", e.target.value)}
                className="mt-1 w-full rounded-lg border p-3"
              />
            </label>
          </div>

          <label className="block text-sm">
            Стоимость приёма
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.price}
              onChange={(e) => changeField("price", e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600">{error}</p>
          )}

          {message && (
            <p role="status" className="text-sm text-green-700">{message}</p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white disabled:opacity-50"
            >
              {isPending
                ? "Сохранение..."
                : editingId
                  ? "Сохранить изменения"
                  : "Добавить врача"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-5 py-3"
              >
                Отмена
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Список врачей</h2>

        {loadError ? (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-4 text-red-700">
            {loadError}
          </p>
        ) : doctors.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">Врачей пока нет</p>
            <p className="mt-2 text-sm text-gray-500">
              Добавьте первого врача через форму.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {doctors.map((doctor) => (
              <article key={doctor.id} className="rounded-xl border bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{doctor.full_name}</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {doctor.specialty} · {doctor.clinic}
                    </p>
                    <p className="mt-2 text-sm">
                      Стаж: {doctor.experience_years} лет · Рейтинг: {doctor.rating}
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {Number(doctor.price).toLocaleString("ru-RU")} ₽
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(doctor)}
                      disabled={isPending}
                      className="rounded-lg border px-3 py-2 text-sm"
                    >
                      Изменить
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(doctor.id)}
                      disabled={isPending}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
