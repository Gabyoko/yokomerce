import { apiFetch } from "@/shared/api/client";
import type { CustomerSummary } from "@/shared/types";

/** GET /me/customers — quién te compró, los más recientes primero (plan Pro). */
export function listCustomers(): Promise<CustomerSummary[]> {
  return apiFetch<CustomerSummary[]>("/me/customers");
}
