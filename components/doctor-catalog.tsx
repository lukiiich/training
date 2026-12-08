"use client";

import { useState } from "react";
import { DoctorCard } from "@/components/doctor-card";
import { Button } from "@/components/ui/button";
import {
  DOCTORS,
  SPECIALTIES,
  filterDoctors,
  type DoctorsFilter,
} from "@/lib/doctors";

export function DoctorCatalog() {
  const [filter, setFilter] = useState<DoctorsFilter>("all");
  const visibleDoctors = filterDoctors(DOCTORS, filter);

  return (
    <section aria-labelledby="catalog-heading" className="mt-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="catalog-heading" className="text-title font-semibold">
            Каталог врачей
          </h2>
          <p className="mt-2 text-body text-secondary">
            Выберите специализацию — карточки обновятся сразу.
          </p>
        </div>
        <p className="self-start rounded-control border border-line bg-muted px-3 py-2 text-caption text-secondary sm:self-auto">
          Демонстрационные данные: имена и описания вымышлены
        </p>
      </div>

      <div
        role="group"
        aria-label="Фильтр по специализации"
        className="mt-6 flex flex-wrap gap-2"
      >
        <Button
          type="button"
          variant={filter === "all" ? "default" : "outline"}
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          Все
        </Button>
        {SPECIALTIES.map((specialty) => (
          <Button
            key={specialty.id}
            type="button"
            variant={filter === specialty.id ? "default" : "outline"}
            aria-pressed={filter === specialty.id}
            onClick={() => setFilter(specialty.id)}
          >
            {specialty.label}
          </Button>
        ))}
      </div>

      {visibleDoctors.length > 0 ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleDoctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-card border border-line bg-surface p-10 text-center shadow-card">
          <p className="text-title font-semibold">Врачи не найдены</p>
          <p className="mt-2 text-body text-secondary">
            По выбранной специальности пока нет специалистов.
          </p>
          <Button type="button" className="mt-5" onClick={() => setFilter("all")}>
            Показать всех
          </Button>
        </div>
      )}
    </section>
  );
}
