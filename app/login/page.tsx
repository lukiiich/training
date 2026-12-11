
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Пароль должен содержать минимум 8 символов.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });

        if (error) {
          console.error("Supabase login error:", error);
          setMessage(error.message);
          return;
        }

        setMessage("Регистрация выполнена. Проверьте почту для подтверждения аккаунта.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push("/dashboard");
        router.refresh();
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Произошла ошибка. Попробуйте ещё раз."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
      <h1 className="text-3xl font-semibold">MedCare</h1>
      <p className="mt-2 text-sm text-gray-500">
        {isRegister ? "Создание аккаунта пациента" : "Вход в личный кабинет"}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {isRegister && (
          <label className="block text-sm">
            ФИО
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3"
              placeholder="Иван Иванов"
            />
          </label>
        )}

        <label className="block text-sm">
          Электронная почта
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
            placeholder="example@mail.com"
          />
        </label>

        <label className="block text-sm">
          Пароль
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
            placeholder="Минимум 8 символов"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-medium text-white disabled:opacity-50"
        >
          {loading
            ? "Подождите..."
            : isRegister
              ? "Зарегистрироваться"
              : "Войти"}
        </button>
      </form>

      {message && (
        <p role="status" className="mt-4 text-sm">
          {message}
        </p>
      )}

      <button
        type="button"
        onClick={() => {
          setIsRegister(!isRegister);
          setMessage("");
        }}
        className="mt-6 text-sm text-blue-600"
      >
        {isRegister
          ? "Уже есть аккаунт? Войти"
          : "Нет аккаунта? Зарегистрироваться"}
      </button>
    </main>
  );
}
