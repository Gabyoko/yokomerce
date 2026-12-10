import { isValidISODate, todayInLima } from "@/shared/lib/dates";
import type { ISODate } from "@/shared/types";

/*
 * Rango de fechas para exportar pedidos (plan Pro). Son días de Lima y el último se incluye.
 * Las mismas reglas que el back: hasta un año y la fecha final no antes que la inicial.
 */
export const EXPORT_MAX_DAYS = 366;

export type ExportRange = { from: ISODate; to: ISODate };

/** Del 1 del mes a hoy. */
export function defaultExportRange(now: Date = new Date()): ExportRange {
  const today = todayInLima(now);
  return { from: `${today.slice(0, 8)}01`, to: today };
}

/** Errores del rango por campo (from, to); vacío si está bien. */
export function exportRangeErrors({ from, to }: ExportRange): Partial<Record<keyof ExportRange, string>> {
  const errors: Partial<Record<keyof ExportRange, string>> = {};
  if (!isValidISODate(from)) errors.from = "Elige una fecha válida.";
  if (!isValidISODate(to)) errors.to = "Elige una fecha válida.";
  if (errors.from || errors.to) return errors;
  if (from > to) errors.to = "La fecha final debe ser igual o posterior a la inicial.";
  else if ((Date.parse(to) - Date.parse(from)) / 86_400_000 > EXPORT_MAX_DAYS) errors.from = "Elige un rango de hasta un año.";
  return errors;
}

export function exportPath({ from, to }: ExportRange): string {
  return `/me/orders/export?${new URLSearchParams({ from, to }).toString()}`;
}
