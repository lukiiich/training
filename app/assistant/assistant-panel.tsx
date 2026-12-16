"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { askAssistant } from "./actions";
import type { AssistantAnswer, AssistantResult } from "@/lib/llm/assistant";
import { DEMO_ANSWERS, DEMO_INPUT, type DemoState } from "./demo-states";

// Импортируются только типы: системный промпт и логика остаются на сервере.
const MAX_CHARS = 1000;
// Сервер обрывает запрос к модели через 25 с; клиент ждёт чуть дольше.
const CLIENT_TIMEOUT_MS = 35_000;

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "answer"; answer: AssistantAnswer }
  | { kind: "error"; message: string }
  | { kind: "timeout" };

const TIMEOUT_MESSAGE = "Ассистент не ответил вовремя. Попробуйте ещё раз.";
const NETWORK_MESSAGE =
  "Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.";

function phaseFromDemo(state: DemoState | null): Phase {
  switch (state) {
    case "loading":
      return { kind: "loading" };
    case "error":
      return {
        kind: "error",
        message:
          "Не удалось получить рекомендацию. Попробуйте ещё раз или выберите врача в каталоге самостоятельно.",
      };
    case "timeout":
      return { kind: "timeout" };
    case "success":
    case "insufficient":
    case "emergency":
      return { kind: "answer", answer: DEMO_ANSWERS[state] };
    default:
      return { kind: "idle" };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | "timeout"> {
  return Promise.race([
    promise,
    new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), ms)),
  ]);
}

export default function AssistantPanel({ demoState }: { demoState: DemoState | null }) {
  const [text, setText] = useState(demoState ? DEMO_INPUT : "");
  const [phase, setPhase] = useState<Phase>(() => phaseFromDemo(demoState));
  const [inputError, setInputError] = useState("");
  const lastQuery = useRef(demoState ? DEMO_INPUT : "");
  const requestId = useRef(0);

  const isLoading = phase.kind === "loading";

  async function run(query: string) {
    const trimmed = query.trim();
    if (!trimmed) {
      setInputError("Опишите, что вас беспокоит.");
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setInputError(`Сократите описание до ${MAX_CHARS} символов.`);
      return;
    }
    setInputError("");
    lastQuery.current = trimmed;

    if (demoState) {
      // В демо-режиме повтор просто показывает пример ответа.
      setPhase({ kind: "answer", answer: DEMO_ANSWERS.success });
      return;
    }

    const id = ++requestId.current;
    setPhase({ kind: "loading" });
    try {
      const result: AssistantResult | "timeout" = await withTimeout(
        askAssistant(trimmed),
        CLIENT_TIMEOUT_MS,
      );
      if (id !== requestId.current) return;
      if (result === "timeout") return setPhase({ kind: "timeout" });
      if (result.ok) return setPhase({ kind: "answer", answer: result.answer });
      if (result.code === "TIMEOUT") return setPhase({ kind: "timeout" });
      if (result.code === "EMPTY_INPUT" || result.code === "INPUT_TOO_LONG") {
        setInputError(result.message);
        return setPhase({ kind: "idle" });
      }
      setPhase({ kind: "error", message: result.message });
    } catch {
      if (id === requestId.current) setPhase({ kind: "error", message: NETWORK_MESSAGE });
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(text);
  }

  return (
    <div className="mt-8 space-y-6">
      <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-6">
        <label htmlFor="assistant-input" className="block text-sm font-medium">
          Что вас беспокоит?
        </label>
        <textarea
          id="assistant-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_CHARS}
          rows={5}
          disabled={isLoading}
          placeholder="Например: третий день болит горло и заложен нос, температуры нет"
          aria-describedby="assistant-hint assistant-input-error"
          className="mt-2 w-full rounded-lg border p-3 disabled:bg-gray-50"
        />
        <div className="mt-1 flex justify-between gap-4 text-xs text-gray-500">
          <p id="assistant-hint">Не указывайте ФИО, адрес и номер полиса.</p>
          <p>
            {text.length} / {MAX_CHARS}
          </p>
        </div>
        {inputError && (
          <p id="assistant-input-error" role="alert" className="mt-2 text-sm text-red-700">
            {inputError}
          </p>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="mt-4 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white disabled:opacity-60"
        >
          {isLoading ? "Подбираем специалиста…" : "Подобрать специалиста"}
        </button>
      </form>

      <section aria-live="polite" aria-busy={isLoading}>
        {phase.kind === "loading" && (
          <div data-testid="llm-loading" className="rounded-xl border bg-white p-6">
            <p className="font-medium">Подбираем специализацию…</p>
            <p className="mt-1 text-sm text-gray-500">Обычно это занимает несколько секунд.</p>
            <div className="mt-4 space-y-2" aria-hidden="true">
              <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        )}

        {phase.kind === "error" && (
          <div data-testid="llm-error" role="alert" className="rounded-xl bg-red-50 p-6 text-red-800">
            <p className="font-medium">Не получилось</p>
            <p className="mt-1 text-sm">{phase.message}</p>
            <RetryActions onRetry={() => run(lastQuery.current)} />
          </div>
        )}

        {phase.kind === "timeout" && (
          <div data-testid="llm-timeout" role="alert" className="rounded-xl bg-amber-50 p-6 text-amber-900">
            <p className="font-medium">Превышено время ожидания</p>
            <p className="mt-1 text-sm">{TIMEOUT_MESSAGE}</p>
            <RetryActions onRetry={() => run(lastQuery.current)} />
          </div>
        )}

        {phase.kind === "answer" && <AnswerView answer={phase.answer} />}
      </section>

      <p className="text-xs text-gray-500">
        Ассистент не ставит диагноз, не назначает лечение и не заменяет консультацию врача.
        Он не записывает на приём сам — запись вы оформляете в каталоге.
      </p>
    </div>
  );
}

function RetryActions({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
      >
        Повторить
      </button>
      <Link href="/appointments" className="rounded-lg border bg-white px-4 py-2 text-sm text-gray-800">
        Выбрать врача самостоятельно
      </Link>
    </div>
  );
}

function AnswerView({ answer }: { answer: AssistantAnswer }) {
  if (answer.status === "emergency") {
    return (
      <div data-testid="llm-emergency" role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-6 text-red-900">
        <p className="text-lg font-semibold">Нужна срочная помощь</p>
        <p className="mt-2">{answer.explanation}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href="tel:103" className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white">
            Позвонить 103
          </a>
          <a href="tel:112" className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white">
            Позвонить 112
          </a>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="llm-answer" className="rounded-xl border bg-white p-6">
      {answer.specialty ? (
        <>
          <p className="text-sm text-gray-500">
            {answer.status === "ok" ? "Рекомендуемая специализация" : "Можно начать с"}
          </p>
          <p className="mt-1 text-2xl font-semibold">{answer.specialty}</p>
        </>
      ) : (
        <p className="text-lg font-semibold">
          {answer.status === "off_topic" ? "Не могу помочь с этим запросом" : "Нужно больше подробностей"}
        </p>
      )}

      <p className="mt-3">{answer.explanation}</p>

      {answer.questions.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium">Чтобы подсказать точнее, уточните:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {answer.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      )}

      {answer.catalogUrl && answer.specialty && (
        <Link
          href={answer.catalogUrl}
          className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 font-medium text-white"
        >
          Показать врачей: {answer.specialty}
        </Link>
      )}
    </div>
  );
}
