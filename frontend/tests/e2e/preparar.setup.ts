import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

import { expect, test as setup } from "@playwright/test";

import { E2E, ownerEmail } from "./env";

/*
 * Corre antes que las demás pruebas (proyecto "preparar"):
 * 1. Crea o abre las cuentas de Supabase de los dueños de prueba.
 * 2. Deja la base yokomerce_e2e con las tres tiendas de prueba, a nombre de esas cuentas.
 * 3. Ingresa con cada cuenta por la pantalla real y guarda la sesión para las pruebas.
 */

type AuthResponse = { access_token?: string; user?: { id: string }; error_code?: string; msg?: string };

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta ${name} en frontend/.env.local (ver .env.example).`);
  return value;
}

async function supabaseAuth(path: string, email: string, password: string) {
  const res = await fetch(`${required("NEXT_PUBLIC_SUPABASE_URL")}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return { status: res.status, body: (await res.json()) as AuthResponse };
}

/** Entra con la cuenta; si todavía no existe, la crea (necesita "Confirm email" apagado en Supabase). */
async function ensureAccount(email: string, password: string) {
  let { status, body } = await supabaseAuth("token?grant_type=password", email, password);
  if (status === 400 && body.error_code === "invalid_credentials") {
    ({ status, body } = await supabaseAuth("signup", email, password));
  }
  if (!body.access_token || !body.user) {
    throw new Error(`No se pudo entrar con ${email} (${status} ${body.error_code ?? ""} ${body.msg ?? ""}). ¿"Confirm email" está apagado?`);
  }
  return { subject: body.user.id, token: body.access_token };
}

setup("preparar base y sesiones", async ({ browser }) => {
  setup.setTimeout(180_000);
  const password = required("E2E_OWNER_PASSWORD");
  const accounts: Record<string, { subject: string; token: string }> = {};
  for (const slug of E2E.owners) accounts[slug] = await ensureAccount(ownerEmail(slug), password);

  const owners = E2E.owners.flatMap((slug) => ["--owner", `${slug}=${accounts[slug]!.subject}`]);
  execFileSync("python", ["-m", "uv", "run", "python", "e2e_prepare.py", ...owners], {
    cwd: "../backend",
    env: { ...process.env, DATABASE_URL: E2E.database },
    stdio: "inherit",
  });

  mkdirSync(E2E.authDir, { recursive: true });
  // Tokens para llamar a /me/* directo desde las pruebas (duran 1 hora)
  const tokens = Object.fromEntries(E2E.owners.map((slug) => [slug, accounts[slug]!.token]));
  writeFileSync(`${E2E.authDir}/tokens.json`, JSON.stringify(tokens));

  for (const slug of E2E.owners) {
    const context = await browser.newContext({ baseURL: E2E.site });
    const page = await context.newPage();
    await page.goto("/ingresar");
    await page.getByLabel("Correo").fill(ownerEmail(slug));
    await page.getByLabel("Contraseña").fill(password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await page.waitForURL(/\/panel$/);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await context.storageState({ path: `${E2E.authDir}/${slug}.json` });
    await context.close();
  }
});
