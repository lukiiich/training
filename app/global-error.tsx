"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="ru">
      <body>
        <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
          <h1 className="text-2xl font-semibold">Что-то пошло не так</h1>
          <p className="mt-3 text-gray-600">
            Обновите страницу. Если ошибка повторится, попробуйте позже.
          </p>
        </main>
      </body>
    </html>
  );
}
