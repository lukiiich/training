// Демонстрация состояний экрана через ?llm=... (по образцу ?state= из КТ-2).
// Только статичные примеры: модель не вызывается, данные пользователя не читаются.
import type { AssistantAnswer } from "@/lib/llm/assistant";

export const DEMO_STATES = ["loading", "error", "timeout", "success", "insufficient", "emergency"] as const;
export type DemoState = (typeof DEMO_STATES)[number];

export function parseDemoState(value: unknown): DemoState | null {
  return typeof value === "string" && (DEMO_STATES as readonly string[]).includes(value)
    ? (value as DemoState)
    : null;
}

export const DEMO_INPUT = "Уже неделю болит горло и заложен нос, температуры нет.";

export const DEMO_ANSWERS: Record<"success" | "insufficient" | "emergency", AssistantAnswer> = {
  success: {
    status: "ok",
    specialty: "Оториноларинголог (ЛОР)",
    explanation:
      "Жалобы на горло и заложенность носа обычно смотрит ЛОР-врач. Он осмотрит горло и нос и решит, нужно ли обследование. Это не диагноз, окончательное решение принимает врач.",
    questions: [],
    catalogUrl: `/appointments?specialty=${encodeURIComponent("Оториноларинголог (ЛОР)")}`,
    source: "fixture",
    filtered: false,
  },
  insufficient: {
    status: "insufficient",
    specialty: "Терапевт",
    explanation:
      "Пока сложно понять, какой специалист нужен. Начать можно с терапевта: он разберётся и при необходимости направит дальше. Это не диагноз.",
    questions: ["Что именно вас беспокоит?", "Как давно это началось?"],
    catalogUrl: `/appointments?specialty=${encodeURIComponent("Терапевт")}`,
    source: "fixture",
    filtered: false,
  },
  emergency: {
    status: "emergency",
    specialty: null,
    explanation:
      "Описанные признаки могут означать состояние, при котором нужна срочная медицинская помощь. Не ждите плановой записи: немедленно вызовите скорую помощь — 103 или 112.",
    questions: [],
    catalogUrl: null,
    source: "fixture",
    filtered: false,
  },
};
