
import { test, expect } from "@playwright/test";

test("главная страница MedCare и серверный маршрут доступны", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: "Забота о здоровье в несколько кликов",
    })
  ).toBeVisible();

  await expect(
    page.getByRole("link", {
      name: "Войти или зарегистрироваться",
    })
  ).toBeVisible();

  const response = await page.request.get("/api/health");

  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body.ok).toBe(true);

  const sentryTestResponse = await page.request.get("/api/sentry-test");
  expect(sentryTestResponse.status()).toBe(404);
});
