import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { API, loginAs, ownerAuth } from "./helpers";

/*
 * Funciones del plan Pro contra el back real (durante la beta todas las tiendas son Pro):
 * exportar pedidos a Excel, lista de clientes y color de la tienda.
 */
const STORE = "dulcesdeana";

test("exportar pedidos descarga un CSV para Excel", async ({ page, context }) => {
  await loginAs(context, STORE);
  await page.goto("/panel");
  await page.getByRole("button", { name: "Exportar" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Desde")).toHaveValue(/^\d{4}-\d{2}-01$/);
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Descargar" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^pedidos-dulcesdeana-\d{4}-\d{2}-01-a-\d{4}-\d{2}-\d{2}\.csv$/);
  const content = readFileSync(await download.path(), "utf-8");
  expect(content.startsWith("﻿Número,Fecha,Hora,Estado,Cliente")).toBe(true);
  await expect(dialog).toBeHidden();
});

test("la lista de clientes muestra a quien compró, con su WhatsApp", async ({ page, context, request }) => {
  const customers = (await (await request.get(`${API}/me/customers`, { headers: ownerAuth(STORE) })).json()) as { name: string }[];
  await loginAs(context, STORE);
  await page.goto("/panel/clientes");
  await expect(page.getByRole("heading", { name: "Clientes", level: 1 })).toBeVisible();
  const first = customers[0]!;
  await expect(page.getByText(first.name).first()).toBeVisible();
  await expect(page.getByRole("link", { name: `Escribir a ${first.name} por WhatsApp` }).first()).toHaveAttribute("href", /^https:\/\/wa\.me\/51\d{9}$/);
  await page.getByLabel("Buscar clientes").fill("zzzz-nadie");
  await expect(page.getByText("No encontramos clientes")).toBeVisible();
});

test("el color elegido se ve en la tienda", async ({ page, context, request }) => {
  await request.patch(`${API}/me/store`, { headers: ownerAuth(STORE), data: { brandColor: "azul" } });
  try {
    await page.goto(`/${STORE}`);
    const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim());
    expect(primary.toLowerCase()).toBe("#1f5fad");
    // En Configuración se ve el color elegido
    await loginAs(context, STORE);
    await page.goto("/panel/configuracion");
    await expect(page.getByRole("radio", { name: "Azul" })).toBeChecked();
  } finally {
    await request.patch(`${API}/me/store`, { headers: ownerAuth(STORE), data: { brandColor: null } });
  }
});
