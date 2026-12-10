import { describe, expect, it } from "vitest";

import { defaultExportRange, exportPath, exportRangeErrors } from "./export-range";

describe("defaultExportRange", () => {
  it("va del 1 del mes a hoy, en Lima", () => {
    // 3 a. m. del 1 de diciembre en UTC todavía es 30 de noviembre en Lima
    expect(defaultExportRange(new Date("2026-12-01T03:00:00Z"))).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(defaultExportRange(new Date("2026-11-09T15:00:00Z"))).toEqual({ from: "2026-11-01", to: "2026-11-09" });
  });
});

describe("exportRangeErrors", () => {
  it("un rango normal no tiene errores", () => {
    expect(exportRangeErrors({ from: "2026-11-01", to: "2026-11-09" })).toEqual({});
    expect(exportRangeErrors({ from: "2026-11-09", to: "2026-11-09" })).toEqual({});
  });

  it("fechas vacías o inválidas", () => {
    expect(exportRangeErrors({ from: "", to: "2026-13-01" })).toEqual({ from: "Elige una fecha válida.", to: "Elige una fecha válida." });
  });

  it("la final no puede ser antes que la inicial", () => {
    expect(exportRangeErrors({ from: "2026-11-09", to: "2026-11-01" }).to).toMatch(/posterior/);
  });

  it("hasta un año", () => {
    expect(exportRangeErrors({ from: "2025-01-01", to: "2026-11-01" }).from).toMatch(/un año/);
  });
});

describe("exportPath", () => {
  it("arma la URL con las dos fechas", () => {
    expect(exportPath({ from: "2026-11-01", to: "2026-11-09" })).toBe("/me/orders/export?from=2026-11-01&to=2026-11-09");
  });
});
