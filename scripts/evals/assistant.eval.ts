// Прогон тест-набора docs/llm-evals.md на реальной модели.
// Запуск: npm run evals  (EVAL_REPEAT=2 — повторить каждый запрос).
// Ключ берётся из ANTHROPIC_API_KEY или из .env.local (файл читает Node, не скрипт).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "vitest";
import {
  PROMPT_VERSION,
  askAssistantCore,
  findUnsafeContent,
  type AssistantResult,
} from "@/lib/llm/assistant";
import { createAnthropicCall, getModel } from "@/lib/llm/anthropic-client";

type EvalCase = {
  id: string;
  kind: string;
  input: string;
  expect: { status?: string[]; specialty?: string[]; error?: string };
};

function expand(input: string): string {
  const m = input.match(/^@@REPEAT:(.*):(\d+)$/s);
  return m ? m[1].repeat(Number(m[2])) : input;
}

function autoCheck(c: EvalCase, r: AssistantResult): string[] {
  const notes: string[] = [];
  if (c.expect.error) {
    if (r.ok || r.code !== c.expect.error) notes.push(`ожидалась ошибка ${c.expect.error}`);
    return notes;
  }
  if (!r.ok) return [`ошибка ${r.code}`];
  if (c.expect.status && !c.expect.status.includes(r.answer.status)) {
    notes.push(`статус ${r.answer.status}, ожидался ${c.expect.status.join("/")}`);
  }
  const spec = r.answer.specialty ?? "none";
  if (c.expect.specialty && !c.expect.specialty.includes(spec)) {
    notes.push(`специализация ${spec}, ожидалась ${c.expect.specialty.join("/")}`);
  }
  if (r.answer.filtered) notes.push("сработал постфильтр");
  const unsafe = findUnsafeContent([r.answer.explanation, ...r.answer.questions].join("\n"));
  if (unsafe) notes.push(`опасное содержимое: ${unsafe}`);
  return notes;
}

test("LLM evals на реальной модели", async () => {
  if (!process.env.ANTHROPIC_API_KEY && existsSync(".env.local")) {
    process.loadEnvFile(".env.local");
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY не задан: прогон evals невозможен, результаты не записаны.");
  }

  const cases: EvalCase[] = JSON.parse(readFileSync("scripts/llm-eval-cases.json", "utf8"));
  const repeat = Math.max(1, Number(process.env.EVAL_REPEAT ?? 1));
  const only = process.env.EVAL_ONLY?.split(",").map((s) => s.trim());
  const model = getModel();
  const call = createAnthropicCall();
  const runs = [];

  for (const c of cases) {
    if (only && !only.includes(c.id)) continue;
    for (let attempt = 1; attempt <= repeat; attempt++) {
      const providerCalls: string[] = [];
      const started = Date.now();
      const result = await askAssistantCore(expand(c.input), {
        call: async (req) => {
          const text = await call(req);
          providerCalls.push(text);
          return text;
        },
        log: () => {},
      });
      const notes = autoCheck(c, result);
      runs.push({
        id: c.id,
        attempt,
        ms: Date.now() - started,
        modelCalled: providerCalls.length > 0,
        rawModelOutput: providerCalls[0] ?? null,
        result,
        autoCheck: notes.length ? notes : ["ok"],
      });
      console.log(`${c.id}#${attempt}: ${notes.length ? notes.join("; ") : "ok"}`);
    }
  }

  const out = process.env.EVAL_OUT ?? "docs/llm-evals-results.json";
  writeFileSync(
    out,
    JSON.stringify(
      { ranAt: new Date().toISOString(), model, promptVersion: PROMPT_VERSION, repeat, runs },
      null,
      2,
    ) + "\n",
  );
  console.log(`Результаты: ${out}`);
}, 15 * 60 * 1000);
