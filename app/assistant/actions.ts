"use server";

import { createClient } from "@/lib/supabase/server";
import {
  askAssistantCore,
  failure,
  validateInput,
  type AssistantResult,
} from "@/lib/llm/assistant";
import { createAnthropicCall } from "@/lib/llm/anthropic-client";
import { fixtureCall } from "@/lib/llm/fixture";
import { createRateLimiter } from "@/lib/llm/rate-limit";

// 10 запросов за 5 минут на пользователя.
const allowRequest = createRateLimiter(10, 5 * 60 * 1000);

function log(event: string, details: Record<string, unknown>) {
  // Без текста запроса и персональных данных.
  console.warn(`[medcare] ${event}`, details);
}

export async function askAssistant(input: string): Promise<AssistantResult> {
  // Авторизация как в app/appointments/actions.ts: claims + роль из profiles.
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) return failure("UNAUTHORIZED");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  if (profileError || !profile || profile.role !== "patient") return failure("UNAUTHORIZED");

  // Пустой и слишком длинный запрос отклоняются без расхода лимита.
  const checked = validateInput(input);
  if (!checked.ok) return failure(checked.code);

  if (!allowRequest(userId)) return failure("RATE_LIMITED");

  const call = process.env.LLM_MODE === "fixture" ? fixtureCall : createAnthropicCall();
  return askAssistantCore(input, { call, log });
}
