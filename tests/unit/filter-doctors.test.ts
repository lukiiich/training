import { expect, test } from "vitest";
import {
  DOCTORS,
  SPECIALTIES,
  filterDoctors,
  formatExperience,
} from "@/lib/doctors";

const forbiddenWords = ["рекоменд", "назнач", "диагноз", "лечен"];

test("«Все» возвращает исходный список врачей в исходном порядке", () => {
  const result = filterDoctors(DOCTORS, "all");
  expect(result).toHaveLength(8);
  expect(result.map((doctor) => doctor.id)).toEqual(
    DOCTORS.map((doctor) => doctor.id),
  );
});

test("фильтр по специальности оставляет только нужных врачей", () => {
  const cardiologists = filterDoctors(DOCTORS, "cardiologist");
  expect(cardiologists.map((doctor) => doctor.fullName)).toEqual([
    "Мария Волкова",
    "Сергей Крайнов",
  ]);
  expect(
    cardiologists.every((doctor) => doctor.specialty === "cardiologist"),
  ).toBe(true);
});

test("у каждой специальности есть ровно два демонстрационных врача", () => {
  for (const specialty of SPECIALTIES) {
    const result = filterDoctors(DOCTORS, specialty.id);
    expect(result, specialty.id).toHaveLength(2);
  }
});

test("фильтрация пустого массива даёт пустой результат", () => {
  expect(filterDoctors([], "therapist")).toEqual([]);
});

test("фильтрация не мутирует исходный массив", () => {
  const before = DOCTORS.map((doctor) => doctor.id);
  filterDoctors(DOCTORS, "neurologist");
  expect(DOCTORS.map((doctor) => doctor.id)).toEqual(before);
});

test("демонстрационные данные целостны", () => {
  const ids = DOCTORS.map((doctor) => doctor.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(DOCTORS).toHaveLength(8);
  for (const doctor of DOCTORS) {
    expect(doctor.fullName.length).toBeGreaterThan(0);
    expect(doctor.description.length).toBeGreaterThan(0);
    expect(doctor.experienceYears).toBeGreaterThan(0);
    const description = doctor.description.toLowerCase();
    for (const word of forbiddenWords) {
      expect(description, `${doctor.id}: ${word}`).not.toContain(word);
    }
  }
});

test("стаж склоняется по правилам русского языка", () => {
  expect(formatExperience(1)).toBe("1 год");
  expect(formatExperience(4)).toBe("4 года");
  expect(formatExperience(7)).toBe("7 лет");
  expect(formatExperience(12)).toBe("12 лет");
  expect(formatExperience(21)).toBe("21 год");
  expect(formatExperience(22)).toBe("22 года");
});
