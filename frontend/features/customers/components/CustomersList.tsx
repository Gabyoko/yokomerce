"use client";

import { MessageCircle, Search, Users } from "lucide-react";
import { useState } from "react";

import { formatPeruPhone } from "@/shared/lib/phone";
import type { CustomerSummary } from "@/shared/types";
import { buttonStyles, Card, Input } from "@/shared/ui";

import { customerSummaryText, customerWhatsAppUrl, filterCustomers, lastOrderText } from "../lib/customers";

/**
 * Clientes de la tienda (plan Pro): quién compró, cuántas veces, cuánto pagó y un botón para escribirle.
 * `now` viene del servidor para que "Último pedido hoy" no cambie al hidratar.
 */
export function CustomersList({ customers, now }: { customers: CustomerSummary[]; now: string }) {
  const [search, setSearch] = useState("");
  const shown = filterCustomers(customers, search);
  const today = new Date(now);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight lg:text-3xl">Clientes</h1>
        <p className="mt-1 text-[15px] text-ink-muted">
          {customers.length === 1 ? "1 cliente" : `${customers.length} clientes`} que te compraron. Escríbeles para avisarles de tus novedades.
        </p>
      </div>

      {customers.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Users aria-hidden size={26} />
          </span>
          <h2 className="text-lg font-bold">Todavía no tienes clientes</h2>
          <p className="max-w-sm text-sm text-ink-muted">Cuando alguien te haga un pedido, aparecerá aquí con su celular y lo que te compró.</p>
        </Card>
      ) : (
        <>
          <Input
            label="Buscar clientes"
            hideLabel
            type="search"
            placeholder="Buscar por nombre o celular"
            icon={<Search />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {shown.length === 0 ? (
            <p className="py-8 text-center text-ink-muted">No encontramos clientes con “{search.trim()}”.</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {shown.map((customer) => {
                const whatsapp = customerWhatsAppUrl(customer.phone);
                return (
                  <li key={customer.phone}>
                    <Card padding="none" className="flex items-center gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold">{customer.name}</p>
                        <p className="text-sm text-ink-muted">{formatPeruPhone(customer.phone)}</p>
                        <p className="mt-1 text-sm">{customerSummaryText(customer)}</p>
                        <p className="text-[13px] text-ink-muted">{lastOrderText(customer.lastOrderAt, today)}</p>
                      </div>
                      {whatsapp && (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noreferrer"
                          className={buttonStyles({ variant: "whatsapp" })}
                          aria-label={`Escribir a ${customer.name} por WhatsApp`}
                        >
                          <MessageCircle aria-hidden />
                          <span className="hidden sm:inline">Escribir</span>
                        </a>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
