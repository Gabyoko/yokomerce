import { defineConfig, devices } from "@playwright/test";

import { E2E } from "./tests/e2e/env";

/*
 * Pruebas en navegador (SPEC.md, sección 13) contra el backend real, en un entorno aparte del de
 * desarrollo para no tocar tus datos:
 * - Back en el puerto 8100 con su propia base, yokomerce_e2e (se borra y recarga en cada corrida).
 * - Front construido para producción en el puerto 3100 (carpeta .next-e2e).
 * - Sesión real con Supabase: cuentas e2e.<tienda>@example.com, con la contraseña E2E_OWNER_PASSWORD.
 * Necesita Docker (PostgreSQL) prendido y, en frontend/.env.local, los datos de Supabase y E2E_OWNER_PASSWORD.
 */
try {
  process.loadEnvFile(".env.local");
} catch {
  // Sin .env.local: preparar.setup.ts avisa qué falta
}

const phone = { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "tests/e2e/.resultados",
  // Las pruebas comparten la misma base: una a la vez
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: E2E.site,
    locale: "es-PE",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
  },
  projects: [
    // Primero: base limpia, cuentas de Supabase y sesiones guardadas
    { name: "preparar", testMatch: /preparar\.setup\.ts/ },
    { name: "celular", use: phone, dependencies: ["preparar"] },
    { name: "computadora", use: desktop, dependencies: ["preparar"] },
  ],
  webServer: [
    {
      name: "back",
      command: "python -m uv run uvicorn app.main:app --port 8100",
      cwd: "../backend",
      url: `${E2E.api}/health`,
      env: {
        APP_ENV: "development",
        DATABASE_URL: E2E.database,
        CORS_ORIGINS: E2E.site,
        PUBLIC_BASE_URL: E2E.api,
        STORAGE_BACKEND: "local",
        UPLOADS_DIR: "uploads/e2e",
      },
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      name: "front",
      command: "npm run build && npm run start -- -p 3100",
      url: E2E.site,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_API_URL: E2E.api,
        NEXT_PUBLIC_SITE_URL: E2E.site,
      },
      reuseExistingServer: true,
      timeout: 300_000,
    },
  ],
});
