import { expect, test } from "@playwright/test";

const patientEmail = process.env.MEDCARE_E2E_PATIENT_EMAIL;
const patientPassword = process.env.MEDCARE_E2E_PATIENT_PASSWORD;
const testProjectEnabled = process.env.MEDCARE_E2E_TEST_PROJECT === "true";
const testConfigRequested = Boolean(
  patientEmail || patientPassword || testProjectEnabled
);

// The trace could contain login form values. Keep this integration test private.
test.use({ trace: "off" });

test("patient creates an appointment, sees it, then cancels it", async ({ page }) => {
  if (!testConfigRequested) {
    test.skip(
      true,
      "Set the dedicated test-project and patient variables to run the Supabase E2E flow."
    );
  }

  if (!patientEmail || !patientPassword || !testProjectEnabled) {
    throw new Error(
      "The Supabase E2E test requires a dedicated patient account and MEDCARE_E2E_TEST_PROJECT=true."
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is required for the Supabase E2E flow.");
  }

  const supabaseHost = new URL(supabaseUrl).hostname;
  const isLocalSupabase = ["localhost", "127.0.0.1", "::1"].includes(
    supabaseHost
  );
  if (
    !isLocalSupabase &&
    process.env.MEDCARE_E2E_ALLOW_REMOTE_TEST_PROJECT !== "true"
  ) {
    throw new Error(
      "Remote Supabase E2E requires explicit MEDCARE_E2E_ALLOW_REMOTE_TEST_PROJECT=true."
    );
  }

  await page.goto("/login");
  await page.getByLabel("Электронная почта").fill(patientEmail);
  await page.getByLabel("Пароль").fill(patientPassword);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("link", { name: /Мои записи/ }).click();
  await expect(
    page.getByRole("heading", { name: "Мои записи", exact: true })
  ).toBeVisible();

  const minutesSinceEpoch = Math.floor(Date.now() / 60_000);
  const dayOffset = 45 + (minutesSinceEpoch % 1447);
  const appointmentDate = new Date();
  appointmentDate.setDate(appointmentDate.getDate() + dayOffset);
  const dateValue = [
    appointmentDate.getFullYear(),
    String(appointmentDate.getMonth() + 1).padStart(2, "0"),
    String(appointmentDate.getDate()).padStart(2, "0"),
  ].join("-");
  const dateLabel = appointmentDate.toLocaleDateString("ru-RU");
  const minuteOfDay = 14 * 60 + 30;
  const timeValue = `${String(Math.floor(minuteOfDay / 60)).padStart(2, "0")}:${String(minuteOfDay % 60).padStart(2, "0")}`;

  await page.getByLabel("Специалист").selectOption({ index: 1 });
  await page.getByLabel("Дата приёма").fill(dateValue);
  await page.getByLabel("Время приёма").fill(timeValue);
  await page.getByRole("button", { name: "Записаться", exact: true }).click();

  await expect(page.getByRole("status")).toContainText(
    "Вы успешно записаны к врачу."
  );

  const appointment = page
    .locator("article")
    .filter({ hasText: dateLabel })
    .filter({ hasText: timeValue });
  await expect(appointment).toHaveCount(1);
  await expect(appointment).toContainText(
    "Статус: Ожидает подтверждения"
  );

  page.once("dialog", (dialog) => dialog.accept());
  await appointment
    .getByRole("button", { name: "Отменить запись", exact: true })
    .click();

  await expect(page.getByRole("status")).toContainText("Запись отменена.");
  await expect(appointment).toContainText("Статус: Отменена");
  await expect(
    appointment.getByRole("button", { name: "Удалить запись", exact: true })
  ).toBeVisible();
});
