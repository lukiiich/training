import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
// Отдельная конфигурация: evals ходят в реальный API и не входят в npm test.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { include: ["scripts/evals/**/*.eval.ts"], environment: "node", testTimeout: 4 * 60 * 60 * 1000 },
});
