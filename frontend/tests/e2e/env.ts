/** Entorno aparte de las pruebas en navegador (ver playwright.config.ts). */
export const E2E = {
  site: "http://localhost:3100",
  api: "http://localhost:8100",
  database: "postgresql+psycopg://yokomerce:yokomerce@localhost:5432/yokomerce_e2e",
  /** Tiendas de prueba con dueño (cuenta de Supabase e2e.<slug>@example.com). */
  owners: ["dulcesdeana", "tallernorte", "fundalab"],
  authDir: "tests/e2e/.auth",
};

export const ownerEmail = (slug: string) => `e2e.${slug}@example.com`;
