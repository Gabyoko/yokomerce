import type { CSSProperties } from "react";

import type { BrandColor } from "@/shared/types";

/*
 * Paleta del plan Pro para personalizar la tienda (SPEC.md, sección 10).
 * Cada color trae sus tres tonos (principal, hover y fondo suave) y todos se leen bien:
 * texto blanco sobre el principal, el principal sobre el fondo de la página y el hover sobre el fondo suave
 * (contraste de al menos 4.5:1; lo revisa brand-colors.test.ts). Por eso no se aceptan colores libres.
 */
export type BrandTones = { name: string; primary: string; hover: string; soft: string };

export const BRAND_COLORS: Record<BrandColor, BrandTones> = {
  terracota: { name: "Terracota", primary: "#C2491F", hover: "#9E3A17", soft: "#FBE7DD" },
  vino: { name: "Vino", primary: "#9B2242", hover: "#7A1A34", soft: "#F7E1E7" },
  rosa: { name: "Rosa", primary: "#B42D6B", hover: "#8F2355", soft: "#FBE3EE" },
  morado: { name: "Morado", primary: "#6D3FA6", hover: "#563185", soft: "#EEE6F7" },
  azul: { name: "Azul", primary: "#1F5FAD", hover: "#184B8A", soft: "#E2ECF8" },
  petroleo: { name: "Petróleo", primary: "#13707A", hover: "#0E5860", soft: "#DDF0F1" },
  bosque: { name: "Bosque", primary: "#2F6B3F", hover: "#245332", soft: "#E3F0E6" },
  grafito: { name: "Grafito", primary: "#3D3A38", hover: "#2A2826", soft: "#ECEAE8" },
};

export const BRAND_COLOR_IDS = Object.keys(BRAND_COLORS) as BrandColor[];

/**
 * Variables CSS que cambian el color principal dentro de un elemento (las clases bg-primary,
 * text-primary, etc. las leen). undefined = el color de Yokomerce.
 */
export function brandColorStyle(color: BrandColor | null | undefined): CSSProperties | undefined {
  if (!color || !(color in BRAND_COLORS)) return undefined;
  const tones = BRAND_COLORS[color];
  return {
    "--color-primary": tones.primary,
    "--color-primary-hover": tones.hover,
    "--color-primary-soft": tones.soft,
  } as CSSProperties;
}
