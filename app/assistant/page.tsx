import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AssistantPanel from "./assistant-panel";
import { parseDemoState } from "./demo-states";
import { getTimeoutMs } from "@/lib/llm/provider";

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const demoState = parseDemoState((await searchParams).llm);

  // Демо-состояния показывают только статичный пример и не обращаются к данным,
  // поэтому доступны без входа. Настоящий запрос к модели — только для пациента
  // (повторная проверка в Server Action askAssistant).
  if (!demoState) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (error || !userId) redirect("/login");

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();
    if (!profile) redirect("/login");
    if (profile.role !== "patient") redirect("/dashboard");
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-600">MedCare</p>
          <h1 className="mt-2 text-3xl font-semibold">AI-ассистент</h1>
          <p className="mt-2 text-gray-500">
            Опишите, что вас беспокоит, и ассистент подскажет, к какому специалисту записаться.
          </p>
        </div>
        <Link href="/dashboard" className="rounded-lg border px-4 py-2 text-sm">
          Личный кабинет
        </Link>
      </div>

      {demoState && (
        <p className="mt-6 rounded-lg border border-dashed p-3 text-sm text-gray-500">
          Демонстрация состояния «{demoState}». Модель не вызывается.
        </p>
      )}

      {/* Клиент ждёт немного дольше серверного таймаута, чтобы увидеть его ответ. */}
      <AssistantPanel demoState={demoState} clientTimeoutMs={getTimeoutMs() + 10_000} />
    </main>
  );
}
