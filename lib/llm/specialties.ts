// Закрытый список специализаций, из которого модель обязана выбирать.
// Значения совпадают с тем, как специализации записываются в таблицу doctors.
export const SPECIALTIES = [
  "Терапевт",
  "Педиатр",
  "Кардиолог",
  "Невролог",
  "Гастроэнтеролог",
  "Оториноларинголог (ЛОР)",
  "Офтальмолог",
  "Дерматолог",
  "Эндокринолог",
  "Пульмонолог",
  "Аллерголог-иммунолог",
  "Уролог",
  "Гинеколог",
  "Травматолог-ортопед",
  "Психотерапевт",
  "Стоматолог",
] as const;

export type Specialty = (typeof SPECIALTIES)[number];

export const NO_SPECIALTY = "none" as const;

export function isSpecialty(value: unknown): value is Specialty {
  return typeof value === "string" && (SPECIALTIES as readonly string[]).includes(value);
}

// Короткие синонимы, чтобы фильтр каталога находил врачей, у которых
// специализация записана иначе ("ЛОР", "Оториноларинголог", "Ортопед").
const CATALOG_ALIASES: Record<Specialty, string[]> = {
  Терапевт: ["терапевт"],
  Педиатр: ["педиатр"],
  Кардиолог: ["кардиолог"],
  Невролог: ["невролог", "невропатолог"],
  Гастроэнтеролог: ["гастроэнтеролог"],
  "Оториноларинголог (ЛОР)": ["оториноларинголог", "лор"],
  Офтальмолог: ["офтальмолог", "окулист"],
  Дерматолог: ["дерматолог", "дерматовенеролог"],
  Эндокринолог: ["эндокринолог"],
  Пульмонолог: ["пульмонолог"],
  "Аллерголог-иммунолог": ["аллерголог", "иммунолог"],
  Уролог: ["уролог"],
  Гинеколог: ["гинеколог"],
  "Травматолог-ортопед": ["травматолог", "ортопед"],
  Психотерапевт: ["психотерапевт", "психиатр", "психолог"],
  Стоматолог: ["стоматолог"],
};

/** Совпадает ли специализация врача из каталога с рекомендованной. */
export function matchesSpecialty(doctorSpecialty: string, wanted: string): boolean {
  const doctor = doctorSpecialty.toLowerCase().replace(/ё/g, "е");
  const aliases = isSpecialty(wanted)
    ? CATALOG_ALIASES[wanted]
    : [wanted.toLowerCase().replace(/ё/g, "е")];
  return aliases.some((alias) => doctor.includes(alias));
}

export function catalogUrl(specialty: Specialty): string {
  return `/appointments?specialty=${encodeURIComponent(specialty)}`;
}
