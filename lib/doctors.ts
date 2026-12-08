// Демонстрационные данные: имена и описания вымышлены и не относятся к реальным врачам.
export const SPECIALTIES = [
  { id: "therapist", label: "Терапевт" },
  { id: "cardiologist", label: "Кардиолог" },
  { id: "neurologist", label: "Невролог" },
  { id: "dermatologist", label: "Дерматолог" },
] as const;

export type SpecialtyId = (typeof SPECIALTIES)[number]["id"];
export type DoctorsFilter = "all" | SpecialtyId;

export interface Doctor {
  id: string;
  fullName: string;
  specialty: SpecialtyId;
  experienceYears: number;
  description: string;
}

export const DOCTORS: readonly Doctor[] = [
  {
    id: "anna-demidova",
    fullName: "Анна Демидова",
    specialty: "therapist",
    experienceYears: 12,
    description:
      "Консультирует взрослых пациентов, уточняет жалобы и историю обследований.",
  },
  {
    id: "igor-melnik",
    fullName: "Игорь Мельник",
    specialty: "therapist",
    experienceYears: 7,
    description:
      "Проводит первичные консультации и помогает подготовиться к дальнейшему обследованию.",
  },
  {
    id: "maria-volkova",
    fullName: "Мария Волкова",
    specialty: "cardiologist",
    experienceYears: 15,
    description:
      "Консультирует по вопросам работы сердца и сосудов, изучает результаты обследований.",
  },
  {
    id: "sergey-kraynov",
    fullName: "Сергей Крайнов",
    specialty: "cardiologist",
    experienceYears: 9,
    description: "Ведёт кардиологические консультации взрослых пациентов.",
  },
  {
    id: "elena-gordeeva",
    fullName: "Елена Гордеева",
    specialty: "neurologist",
    experienceYears: 11,
    description:
      "Проводит неврологические консультации, уточняет историю и результаты обследований.",
  },
  {
    id: "pavel-lisin",
    fullName: "Павел Лисин",
    specialty: "neurologist",
    experienceYears: 6,
    description: "Консультирует взрослых пациентов по неврологическим вопросам.",
  },
  {
    id: "olga-romanova",
    fullName: "Ольга Романова",
    specialty: "dermatologist",
    experienceYears: 10,
    description: "Консультирует по вопросам кожи, волос и ногтей.",
  },
  {
    id: "dmitry-kovalev",
    fullName: "Дмитрий Ковалёв",
    specialty: "dermatologist",
    experienceYears: 4,
    description: "Ведёт приём взрослых пациентов с дерматологическими вопросами.",
  },
];

export function specialtyLabel(id: SpecialtyId): string {
  const specialty = SPECIALTIES.find((item) => item.id === id);
  return specialty?.label ?? id;
}

export function formatExperience(years: number): string {
  const absolute = Math.abs(years);
  const lastTwo = absolute % 100;
  const last = absolute % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return `${years} лет`;
  }
  if (last === 1) {
    return `${years} год`;
  }
  if (last >= 2 && last <= 4) {
    return `${years} года`;
  }
  return `${years} лет`;
}

export function filterDoctors(
  doctors: readonly Doctor[],
  filter: DoctorsFilter,
): Doctor[] {
  if (filter === "all") {
    return [...doctors];
  }
  return doctors.filter((doctor) => doctor.specialty === filter);
}
