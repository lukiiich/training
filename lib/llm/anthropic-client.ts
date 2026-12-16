// Вызов Anthropic Messages API. Ключ читается только из серверной переменной
// ANTHROPIC_API_KEY (без префикса NEXT_PUBLIC_) и никогда не попадает в клиент.
import Anthropic from "@anthropic-ai/sdk";
import { LlmError, type LlmCall } from "./assistant";

export const DEFAULT_MODEL = "claude-opus-5-5";

// Модели, для которых доступен серверный fallback при отказе классификатора.
const FALLBACK_MODELS = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-1",
  "claude-fable-5-2",
]);

export function getModel(env: NodeJS.ProcessEnv = process.env): string {
  return env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}

type BetaMessagesClient = {
  beta: { messages: Pick<Anthropic["beta"]["messages"], "create"> };
};

/** Переводит ошибки SDK в коды MedCare. Порядок — от частного к общему. */
export function mapProviderError(error: unknown): LlmError {
  if (error instanceof LlmError) return error;
  if (error instanceof Anthropic.APIConnectionTimeoutError) return new LlmError("TIMEOUT");
  if (error instanceof Anthropic.APIUserAbortError) return new LlmError("TIMEOUT");
  if (error instanceof Anthropic.RateLimitError) return new LlmError("RATE_LIMITED");
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return new LlmError("NOT_CONFIGURED");
  }
  if (error instanceof Anthropic.APIError) return new LlmError("PROVIDER_ERROR", `status ${error.status}`);
  return new LlmError("PROVIDER_ERROR");
}

export function createAnthropicCall(options: {
  client?: BetaMessagesClient;
  model?: string;
  env?: NodeJS.ProcessEnv;
} = {}): LlmCall {
  const env = options.env ?? process.env;
  const model = options.model ?? getModel(env);

  return async ({ system, userContent, schema, signal, timeoutMs }) => {
    let client = options.client;
    if (!client) {
      const apiKey = env.ANTHROPIC_API_KEY?.trim();
      if (!apiKey) throw new LlmError("NOT_CONFIGURED", "ANTHROPIC_API_KEY is not set");
      client = new Anthropic({ apiKey });
    }

    const useFallback = FALLBACK_MODELS.has(model);

    let response;
    try {
      response = await client.beta.messages.create(
        {
          model,
          max_tokens: 4000,
          system,
          messages: [{ role: "user", content: userContent }],
          output_config: {
            effort: "low",
            format: { type: "json_schema", schema },
          },
          ...(useFallback
            ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
            : {}),
        },
        { signal, timeout: timeoutMs, maxRetries: 1 },
      );
    } catch (error) {
      throw mapProviderError(error);
    }

    if (response.stop_reason === "refusal") {
      throw new LlmError("PROVIDER_ERROR", "refusal");
    }
    if (response.stop_reason === "max_tokens") {
      throw new LlmError("INVALID_RESPONSE", "max_tokens");
    }

    const text = response.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
      .trim();
    if (!text) throw new LlmError("INVALID_RESPONSE", "empty");
    return text;
  };
}
