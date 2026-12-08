import { test, expect } from "@playwright/test";

test("каталог врачей открывается и фильтруется", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Найдите врача",
  );
  await expect(
    page.getByText("Демонстрационные данные: имена и описания вымышлены"),
  ).toBeVisible();

  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(8);

  await page.getByRole("button", { name: "Кардиолог" }).click();
  await expect(page.getByRole("button", { name: "Кардиолог" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: "Мария Волкова" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "Сергей Крайнов" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "Анна Демидова" })).toHaveCount(0);

  await page.getByRole("button", { name: "Все" }).click();
  await expect(page.getByRole("button", { name: "Все" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(cards).toHaveCount(8);
});

test("серверный маршрут доступен без ключей", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ ok: true, layer: "server" });
});
