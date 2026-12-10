import { describe, expect, it } from "vitest";

import { BRAND_COLOR_IDS, BRAND_COLORS, brandColorStyle } from "./brand-colors";

/** Contraste WCAG entre dos colores hexadecimales. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

const PAGE_BACKGROUND = "#FBF7F2";

describe("BRAND_COLORS", () => {
  it.each(BRAND_COLOR_IDS)("%s se lee bien en todos sus usos", (id) => {
    const { primary, hover, soft } = BRAND_COLORS[id];
    expect(contrast("#FFFFFF", primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", hover)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(primary, PAGE_BACKGROUND)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hover, soft)).toBeGreaterThanOrEqual(4.5);
  });

  it("son los mismos 8 colores que acepta el back", () => {
    expect(BRAND_COLOR_IDS).toEqual(["terracota", "vino", "rosa", "morado", "azul", "petroleo", "bosque", "grafito"]);
  });
});

describe("brandColorStyle", () => {
  it("devuelve las tres variables del color", () => {
    expect(brandColorStyle("azul")).toEqual({
      "--color-primary": "#1F5FAD",
      "--color-primary-hover": "#184B8A",
      "--color-primary-soft": "#E2ECF8",
    });
  });

  it("sin color usa el de Yokomerce", () => {
    expect(brandColorStyle(null)).toBeUndefined();
    expect(brandColorStyle(undefined)).toBeUndefined();
  });
});
