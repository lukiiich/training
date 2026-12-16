// Выбор провайдера по серверной переменной LLM_PROVIDER.
// ollama (по умолчанию) — локальная модель без ключа; anthropic — Claude API.
import type { LlmCall } from "./assistant";
import { createAnthropicCall, getModel } from "./anthropic-client";
import { createOllamaCall, getOllamaConfig } from "./ollama-client";
import { fixtureCall } from "./fixture";

export type ProviderName = "ollama" | "anthropic" | "fixture";

// Локальная модель на CPU отвечает заметно дольше облачной.
const DEFAULT_TIMEOUTS: Record<ProviderName, number> = {
  ollama: 120_000,
  anthropic: 25_000,
  fixture: 5_000,
};

export function getProviderName(env: NodeJS.ProcessEnv = process.env): ProviderName {
  if (env.LLM_MODE === "fixture") return "fixture";
  const value = env.LLM_PROVIDER?.trim().toLowerCase();
  return value === "anthropic" ? "anthropic" : "ollama";
}

export function getTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
  const fromEnv = Number(env.LLM_TIMEOUT_MS);
  if (Number.isFinite(fromEnv) && fromEnv >= 1000 && fromEnv <= 600_000) return fromEnv;
  return DEFAULT_TIMEOUTS[getProviderName(env)];
}

export function getProvider(env: NodeJS.ProcessEnv = process.env): {
  name: ProviderName;
  model: string;
  call: LlmCall;
  timeoutMs: number;
} {
  const name = getProviderName(env);
  const timeoutMs = getTimeoutMs(env);
  if (name === "fixture") return { name, model: "fixture", call: fixtureCall, timeoutMs };
  if (name === "anthropic") {
    return { name, model: getModel(env), call: createAnthropicCall({ env }), timeoutMs };
  }
  return { name, model: getOllamaConfig(env).model, call: createOllamaCall({ env }), timeoutMs };
}
