import { expect, test } from "@playwright/test";

import { loginAs } from "./helpers";

/*
 * Formulario de producto en celular: con opciones (Talla S, M, L) aparece la tabla de combinaciones.
 * La tabla se desplaza dentro de su recuadro; la página nunca se sale de la pantalla.
 */
test("la tabla de combinaciones no ensancha la página en celular", async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== "celular", "Solo pasa en pantallas angostas");
  await loginAs(context, "dulcesdeana");
  await page.goto("/panel/productos/nuevo");
  await page.getByRole("button", { name: "Talla", exact: true }).click();
  const values = page.getByLabel("Agregar valores");
  await values.fill("S, M, L");
  await values.press("Enter");
  await expect(page.getByText("Combinaciones (3)")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
