import { daysBetween, formatDateShort, todayInLima } from "@/shared/lib/dates";
import { formatSoles } from "@/shared/lib/money";
import { toWhatsAppNumber } from "@/shared/lib/phone";
import type { CustomerSummary } from "@/shared/types";

/** Busca por nombre (sin importar tildes ni mayúsculas) o por parte del celular. */
export function filterCustomers(customers: CustomerSummary[], search: string): CustomerSummary[] {
  const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const term = plain(search.trim());
  if (!term) return customers;
  const digits = term.replace(/\D/g, "");
  return customers.filter((c) => plain(c.name).includes(term) || (digits.length > 0 && c.phone.includes(digits)));
}

/** "3 pedidos · S/ 120.00 pagados" */
export function customerSummaryText(customer: Pick<CustomerSummary, "ordersCount" | "totalCents">): string {
  const orders = customer.ordersCount === 1 ? "1 pedido" : `${customer.ordersCount} pedidos`;
  return customer.totalCents > 0 ? `${orders} · ${formatSoles(customer.totalCents)} pagados` : orders;
}

/** "Último pedido hoy", "ayer" o "el lun 2 nov" (días de Lima). */
export function lastOrderText(lastOrderAt: string, now: Date = new Date()): string {
  const day = todayInLima(new Date(lastOrderAt));
  const diff = daysBetween(day, todayInLima(now));
  const when = diff === 0 ? "hoy" : diff === 1 ? "ayer" : `el ${formatDateShort(day).toLowerCase()}`;
  return `Último pedido ${when}`;
}

/** Link para escribirle por WhatsApp. */
export function customerWhatsAppUrl(phone: string): string | null {
  const number = toWhatsAppNumber(phone);
  return number ? `https://wa.me/${number}` : null;
}
