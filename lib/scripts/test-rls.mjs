
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const env = readFileSync(".env.local", "utf8");

function getEnv(name) {
  const line = env.match(new RegExp(`^${name}=(.*)$`, "m"));
  if (!line) throw new Error(`Не найдена переменная ${name}`);
  return line[1].trim().replace(/^["']|["']$/g, "");
}

const supabaseUrl = getEnv("NEXT_PUBLIC_SUPABASE_URL");
const publishableKey = getEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

const rl = createInterface({ input, output });

async function login(label, expectedId) {
  const email = await rl.question(`${label} — email: `);
  const password = await rl.question(`${label} — пароль: `);

  const client = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw new Error(`${label}: ошибка входа — ${error.message}`);

  if (data.user.id !== expectedId) {
    throw new Error(`${label}: вошли не под тем аккаунтом. UUID: ${data.user.id}`);
  }

  return client;
}

try {
  const patientA = await login(
    "Пациент A",
    "73801f46-f542-4bc3-ab86-826484b322d2"
  );

  console.log("\nПроверка 1: пациент A читает запись пациента B");

  const { data: foreignRows, error: readError } = await patientA
    .from("appointments")
    .select("id, patient_id, status")
    .eq("id", 1);

  if (readError) throw readError;

  console.log("Чужих записей получено:", foreignRows.length);
  console.log(foreignRows.length === 0 ? "PASS" : "FAIL");

  console.log("\nПроверка 2: пациент A пытается изменить запись B");

  const { data: updatedRows, error: updateError } = await patientA
    .from("appointments")
    .update({ status: "pending" })
    .eq("id", 1)
    .select("id");

  if (updateError) throw updateError;

  console.log("Изменённых записей:", updatedRows.length);
  console.log(updatedRows.length === 0 ? "PASS" : "FAIL");

  await patientA.auth.signOut();

  const patientB = await login(
    "Пациент B",
    "6e6dbcad-81d8-4bb7-85e5-b52bde8b37d3"
  );

  console.log("\nПроверка 3: пациент B читает собственную запись");

  const { data: ownRows, error: ownError } = await patientB
    .from("appointments")
    .select("id, patient_id, status")
    .eq("id", 1);

  if (ownError) throw ownError;

  console.log("Своих записей получено:", ownRows.length);
  console.log(ownRows.length === 1 ? "PASS" : "FAIL");

  await patientB.auth.signOut();

  console.log("\nПроверка завершена.");
} catch (error) {
  console.error("\nОшибка:", error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
