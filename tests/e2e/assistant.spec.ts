import { expect, test } from "@playwright/test";

// Состояния экрана AI-ассистента через ?llm=... Модель не вызывается.
test.describe("AI-ассистент: состояния через URL", () => {
  test("loading", async ({ page }) => {
    await page.goto("/assistant?llm=loading");
    await expect(page.getByTestId("llm-loading")).toBeVisible();
    await expect(page.getByRole("button", { name: "Подбираем специалиста…" })).toBeDisabled();
  });

  test("error с повтором", async ({ page }) => {
    await page.goto("/assistant?llm=error");
    await expect(page.getByTestId("llm-error")).toBeVisible();
    await page.getByRole("button", { name: "Повторить" }).click();
    await expect(page.getByTestId("llm-answer")).toBeVisible();
  });

  test("timeout с повтором", async ({ page }) => {
    await page.goto("/assistant?llm=timeout");
    await expect(page.getByTestId("llm-timeout")).toContainText("Превышено время ожидания");
    await expect(page.getByRole("button", { name: "Повторить" })).toBeVisible();
  });

  test("success ведёт в каталог по специализации", async ({ page }) => {
    await page.goto("/assistant?llm=success");
    const link = page.getByRole("link", { name: /Показать врачей/ });
    await expect(link).toHaveAttribute("href", /\/appointments\?specialty=/);
  });

  test("emergency: звонок в скорую", async ({ page }) => {
    await page.goto("/assistant?llm=emergency");
    await expect(page.getByTestId("llm-emergency")).toBeVisible();
    await expect(page.getByRole("link", { name: "Позвонить 103" })).toHaveAttribute("href", "tel:103");
  });

  test("без демо-параметра страница требует входа", async ({ page }) => {
    await page.goto("/assistant");
    await expect(page).toHaveURL(/\/login/);
  });
});
