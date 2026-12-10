// Contrato de datos: copia exacta de SPEC.md, sección 4. No cambiar sin actualizar la SPEC.
import type { Cents, ISODateTime } from "./common";

/** GET /me/customers (plan Pro): un cliente de la tienda, agrupado por celular. */
export interface CustomerSummary {
  name: string;                        // el nombre de su pedido más reciente
  phone: string;                       // 9 dígitos: "912345678"
  ordersCount: number;                 // sin contar cancelados ni vencidos
  totalCents: Cents;                   // suma de sus pedidos pagados (pagado, preparando o entregado)
  lastOrderAt: ISODateTime;
}
