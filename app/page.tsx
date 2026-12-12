
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (userId) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-20">
        <p className="font-semibold text-blue-600">MedCare</p>
        <h1 className="mt-5 text-4xl font-semibold">Здоровье начинается с заботы</h1>
        <p className="mt-4 text-gray-500">
          Найдите специалиста и запишитесь на приём.
        </p>
        <Link href="/dashboard" className="mt-8 inline-block rounded-lg bg-blue-600 px-6 py-3 text-white">
          Перейти в личный кабинет
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-20">
      <p className="font-semibold text-blue-600">MedCare</p>
      <h1 className="mt-5 max-w-2xl text-5xl font-semibold">
        Забота о здоровье в несколько кликов
      </h1>
      <p className="mt-5 max-w-xl text-lg text-gray-500">
        Находите врачей, выбирайте удобное время и управляйте записями на приём в одном месте.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/login" className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white">
          Войти или зарегистрироваться
        </Link>
      </div>
    </main>
  );
}
