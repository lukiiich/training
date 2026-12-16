// Детерминированный «провайдер» для e2e (LLM_MODE=fixture): без сети и без ключа.
// Не используется для docs/llm-evals.md — там только ответы реальной модели.
import type { LlmCall } from "./assistant";

export const fixtureCall: LlmCall = async ({ userContent }) => {
  const text = userContent.toLowerCase();
  if (text.includes("горло") || text.includes("нос")) {
    return JSON.stringify({
      status: "ok",
      specialty: "Оториноларинголог (ЛОР)",
      explanation:
        "Жалобы на горло и нос обычно смотрит ЛОР-врач. Это не диагноз, окончательное решение примет врач на приёме.",
      questions: [],
    });
  }
  return JSON.stringify({
    status: "insufficient",
    specialty: "Терапевт",
    explanation:
      "Пока сложно понять, какой специалист нужен. Начать можно с терапевта. Это не диагноз.",
    questions: ["Что именно беспокоит?", "Как давно это началось?"],
  });
};
