import type { Metadata } from "next";

import { CustomersList, listCustomers } from "@/features/customers";
import { canUse, ProLock } from "@/features/plans";
import { loadMyStore } from "@/features/store-settings";
import { pageTitle } from "@/shared/lib/brand";

export const metadata: Metadata = { title: pageTitle("Clientes") };

export default async function CustomersPage() {
  const store = await loadMyStore();
  if (!canUse(store, "customers")) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight lg:text-3xl">Clientes</h1>
        <p className="text-[15px] text-ink-muted">
          Mira quién te compró, cuántas veces y cuánto, y escríbeles por WhatsApp para avisarles de tus novedades.
        </p>
        <ProLock>La lista de clientes es parte del plan Pro.</ProLock>
      </div>
    );
  }
  const customers = await listCustomers();
  return <CustomersList customers={customers} now={new Date().toISOString()} />;
}
