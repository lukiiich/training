// Вызов локальной модели через HTTP API Ollama (/api/chat). Запрос идёт только
// с сервера Next.js; адрес Ollama задаётся серверной переменной OLLAMA_BASE_URL
// и никогда не берётся из запроса пользователя. Ключ не нужен.
import { LlmError, type LlmCall } from "./assistant";

export const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
export const DEFAULT_OLLAMA_MODEL = "qwen2.5:3b";

export function getOllamaConfig(env: NodeJS.ProcessEnv = process.env) {
  return {
    baseUrl: (env.OLLAMA_BASE_URL?.trim() || DEFAULT_OLLAMA_URL).replace(/\/+$/, ""),
    model: env.OLLAMA_MODEL?.trim() || DEFAULT_OLLAMA_MODEL,
    // Число потоков CPU; без значения Ollama выбирает сама.
    numThread: Number.isInteger(Number(env.OLLAMA_NUM_THREAD)) && Number(env.OLLAMA_NUM_THREAD) > 0
      ? Number(env.OLLAMA_NUM_THREAD)
      : undefined,
  };
}

type OllamaChatResponse = {
  message?: { role?: string; content?: unknown };
  done?: boolean;
  done_reason?: string;
  error?: string;
};

export function createOllamaCall(options: {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
} = {}): LlmCall {
  const { baseUrl, model, numThread } = getOllamaConfig(options.env ?? process.env);
  const fetchImpl = options.fetchImpl ?? fetch;

  return async ({ system, userContent, schema, signal }) => {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          model,
          stream: false,
          // Ответ ограничен JSON Schema (structured outputs Ollama).
          format: schema,
          options: {
            temperature: 0,
            num_predict: 600,
            ...(numThread ? { num_thread: numThread } : {}),
          },
          keep_alive: "15m",
          messages: [
            { role: "system", content: system },
            { role: "user", content: userContent },
          ],
        }),
      });
    } catch (error) {
      if (signal.aborted || (error instanceof Error && error.name === "AbortError")) {
        throw new LlmError("TIMEOUT");
      }
      // Ollama не запущена / недоступна по адресу.
      throw new LlmError("NOT_CONFIGURED", "ollama unreachable");
    }

    if (response.status === 404) {
      // Модель не скачана (ollama pull) или неверный адрес.
      throw new LlmError("NOT_CONFIGURED", "ollama model not found");
    }
    if (!response.ok) {
      throw new LlmError("PROVIDER_ERROR", `ollama status ${response.status}`);
    }

    let data: OllamaChatResponse;
    try {
      data = (await response.json()) as OllamaChatResponse;
    } catch {
      throw new LlmError("INVALID_RESPONSE", "ollama body is not json");
    }
    if (data.error) throw new LlmError("PROVIDER_ERROR", "ollama error");
    if (data.done_reason === "length") throw new LlmError("INVALID_RESPONSE", "length");

    const text = typeof data.message?.content === "string" ? data.message.content.trim() : "";
    if (!text) throw new LlmError("INVALID_RESPONSE", "empty");
    return text;
  };
}
