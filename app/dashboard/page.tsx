import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/logout-button";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (error || !claims?.sub) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", claims.sub)
    .single();

  if (profileError || !profile) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">MedCare</h1>
        <LogoutButton />
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-medium">
          Добро пожаловать, {profile.full_name || "пользователь"}!
        </h2>
        <p className="mt-2 text-gray-500">
          {profile.role === "admin" ? "Администратор" : "Личный кабинет пациента"}
        </p>
      </section>
    </main>
  );
}