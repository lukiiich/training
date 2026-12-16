
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/logout-button";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .single();

  if (profileError || !profile) redirect("/login");

  const isAdmin = profile.role === "admin";

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-blue-600">MedCare</p>
          <h1 className="mt-2 text-3xl font-semibold">Личный кабинет</h1>
        </div>
        <LogoutButton />
      </header>

      <section className="mt-10">
        <h2 className="text-2xl font-medium">
          Добро пожаловать, {profile.full_name || "пользователь"}!
        </h2>
        <p className="mt-2 text-gray-500">
          {isAdmin ? "Администратор" : "Личный кабинет пациента"}
        </p>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        {isAdmin ? (
          <>
            <Link href="/admin/appointments" className="rounded-xl border bg-white p-6 hover:border-blue-400">
              <h3 className="text-lg font-semibold">Управление записями</h3>
              <p className="mt-2 text-sm text-gray-500">
                Просмотр записей пациентов и изменение статусов.
              </p>
            </Link>
            <Link href="/admin/doctors" className="rounded-xl border bg-white p-6 hover:border-blue-400">
              <h3 className="text-lg font-semibold">Управление врачами</h3>
              <p className="mt-2 text-sm text-gray-500">
                Добавление, редактирование и удаление врачей.
              </p>
            </Link>
          </>
        ) : (
          <>
            <Link href="/appointments" className="rounded-xl border bg-white p-6 hover:border-blue-400">
              <h3 className="text-lg font-semibold">Мои записи</h3>
              <p className="mt-2 text-sm text-gray-500">
                Запись к врачу, просмотр и отмена приёмов.
              </p>
            </Link>
            <Link href="/assistant" className="rounded-xl border bg-white p-6 hover:border-blue-400">
              <h3 className="text-lg font-semibold">AI-ассистент</h3>
              <p className="mt-2 text-sm text-gray-500">
                Подскажет, к какому специалисту записаться. Не ставит диагноз.
              </p>
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
