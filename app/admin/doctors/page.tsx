
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import DoctorsManager from "./doctors-manager";

export default async function AdminDoctorsPage() {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (profileError || profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: doctors, error: doctorsError } = await supabase
    .from("doctors")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">MedCare / Администрирование</p>
          <h1 className="mt-2 text-3xl font-semibold">Управление врачами</h1>
        </div>

        <Link
          href="/dashboard"
          className="rounded-lg border px-4 py-2 text-sm"
        >
          В личный кабинет
        </Link>
      </header>

      <DoctorsManager
        doctors={doctors ?? []}
        loadError={
          doctorsError
            ? "Не удалось загрузить список врачей. Попробуйте обновить страницу."
            : null
        }
      />
    </main>
  );
}
