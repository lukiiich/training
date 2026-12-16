import { describe, expect, test, vi } from "vitest";
import { SYSTEM_PROMPT, askAssistantCore } from "@/lib/llm/assistant";
import { createOllamaCall, getOllamaConfig } from "@/lib/llm/ollama-client";
import { getProvider, getProviderName, getTimeoutMs } from "@/lib/llm/provider";

const env = (vars: Record<string, string>) => vars as unknown as NodeJS.ProcessEnv;

const okContent = JSON.stringify({
  status: "ok",
  specialty: "Терапевт",
  explanation: "Начать можно с терапевта. Это не диагноз.",
  questions: [],
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("адаптер Ollama", () => {
  test("запрос: system и текст пациента раздельно, JSON Schema в format, адрес из env", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ message: { role: "assistant", content: okContent }, done: true, done_reason: "stop" }),
    );
    const call = createOllamaCall({
      env: env({ OLLAMA_BASE_URL: "http://ollama.local:11434/", OLLAMA_MODEL: "test-model" }),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const result = await askAssistantCore("Болит голова", { call });
    expect(result).toMatchObject({ ok: true, answer: { specialty: "Терапевт", source: "model" } });

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://ollama.local:11434/api/chat");
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe("test-model");
    expect(body.stream).toBe(false);
    expect(body.format.required).toContain("specialty");
    expect(body.messages[0]).toEqual({ role: "system", content: SYSTEM_PROMPT });
    expect(body.messages[1].role).toBe("user");
    expect(body.messages[1].content).toContain("<patient_request>");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  test("Ollama не запущена → NOT_CONFIGURED", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const call = createOllamaCall({ env: env({}), fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(await askAssistantCore("болит горло", { call })).toMatchObject({ ok: false, code: "NOT_CONFIGURED" });
  });

  test("модель не скачана (404) → NOT_CONFIGURED", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: "model not found" }, 404));
    const call = createOllamaCall({ env: env({}), fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(await askAssistantCore("болит горло", { call })).toMatchObject({ ok: false, code: "NOT_CONFIGURED" });
  });

  test("ошибка 500 → PROVIDER_ERROR", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: "boom" }, 500));
    const call = createOllamaCall({ env: env({}), fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(await askAssistantCore("болит горло", { call })).toMatchObject({ ok: false, code: "PROVIDER_ERROR" });
  });

  test("обрезанный ответ (done_reason=length) → INVALID_RESPONSE", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ message: { content: '{"status":"ok","spec' }, done: true, done_reason: "length" }),
    );
    const call = createOllamaCall({ env: env({}), fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(await askAssistantCore("болит горло", { call })).toMatchObject({ ok: false, code: "INVALID_RESPONSE" });
  });

  test("таймаут: fetch прерывается сигналом → TIMEOUT", async () => {
    let signal: AbortSignal | undefined;
    const fetchImpl = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_, reject) => {
          signal = init.signal ?? undefined;
          signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        }),
    );
    const call = createOllamaCall({ env: env({}), fetchImpl: fetchImpl as unknown as typeof fetch });
    const result = await askAssistantCore("болит горло", { call, timeoutMs: 20 });
    expect(result).toMatchObject({ ok: false, code: "TIMEOUT" });
    expect(signal?.aborted).toBe(true);
  });

  test("настройки по умолчанию", () => {
    expect(getOllamaConfig(env({}))).toEqual({
      baseUrl: "http://127.0.0.1:11434",
      model: "qwen2.5:3b",
      numThread: undefined,
    });
    expect(getOllamaConfig(env({ OLLAMA_NUM_THREAD: "6" })).numThread).toBe(6);
    expect(getOllamaConfig(env({ OLLAMA_NUM_THREAD: "-1" })).numThread).toBeUndefined();
  });
});

describe("выбор провайдера", () => {
  test("по умолчанию ollama, anthropic по LLM_PROVIDER, fixture для e2e", () => {
    expect(getProviderName(env({}))).toBe("ollama");
    expect(getProviderName(env({ LLM_PROVIDER: "Anthropic" }))).toBe("anthropic");
    expect(getProviderName(env({ LLM_PROVIDER: "anthropic", LLM_MODE: "fixture" }))).toBe("fixture");
    expect(getProviderName(env({ LLM_PROVIDER: "что-то" }))).toBe("ollama");
  });

  test("таймауты по провайдеру и LLM_TIMEOUT_MS в разумных пределах", () => {
    expect(getTimeoutMs(env({}))).toBe(120_000);
    expect(getTimeoutMs(env({ LLM_PROVIDER: "anthropic" }))).toBe(25_000);
    expect(getTimeoutMs(env({ LLM_TIMEOUT_MS: "60000" }))).toBe(60_000);
    expect(getTimeoutMs(env({ LLM_TIMEOUT_MS: "5" }))).toBe(120_000);
    expect(getTimeoutMs(env({ LLM_TIMEOUT_MS: "abc" }))).toBe(120_000);
  });

  test("модель в описании провайдера", () => {
    expect(getProvider(env({ OLLAMA_MODEL: "m" })).model).toBe("m");
    expect(getProvider(env({ LLM_PROVIDER: "anthropic" })).model).toBe("claude-opus-5-5");
  });
});
