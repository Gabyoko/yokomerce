import { describe, expect, it } from "vitest";

import type { CustomerSummary } from "@/shared/types";

import { customerSummaryText, customerWhatsAppUrl, filterCustomers, lastOrderText } from "./customers";

const customer = (name: string, phone: string): CustomerSummary => ({
  name,
  phone,
  ordersCount: 1,
  totalCents: 0,
  lastOrderAt: "2026-11-09T15:00:00Z",
});
const list = [customer("María López", "987654321"), customer("José Ramírez", "912345678")];

describe("filterCustomers", () => {
  it("busca por nombre sin importar tildes ni mayúsculas", () => {
    expect(filterCustomers(list, "maria").map((c) => c.name)).toEqual(["María López"]);
    expect(filterCustomers(list, "RAMIREZ").map((c) => c.name)).toEqual(["José Ramírez"]);
  });

  it("busca por parte del celular, con o sin espacios", () => {
    expect(filterCustomers(list, "912 345").map((c) => c.name)).toEqual(["José Ramírez"]);
  });

  it("sin búsqueda devuelve todos", () => {
    expect(filterCustomers(list, "  ")).toEqual(list);
  });
});

describe("customerSummaryText", () => {
  it("pedidos y lo pagado", () => {
    expect(customerSummaryText({ ordersCount: 3, totalCents: 12000 })).toBe("3 pedidos · S/ 120.00 pagados");
    expect(customerSummaryText({ ordersCount: 1, totalCents: 0 })).toBe("1 pedido");
  });
});

describe("lastOrderText", () => {
  const now = new Date("2026-11-09T20:00:00Z");
  it("hoy, ayer o la fecha, en días de Lima", () => {
    expect(lastOrderText("2026-11-09T14:00:00Z", now)).toBe("Último pedido hoy");
    // 1 a. m. UTC del 9 todavía es 8 de noviembre en Lima
    expect(lastOrderText("2026-11-09T01:00:00Z", now)).toBe("Último pedido ayer");
    expect(lastOrderText("2026-11-02T15:00:00Z", now)).toBe("Último pedido el lun 2 nov");
  });
});

describe("customerWhatsAppUrl", () => {
  it("arma el link con el prefijo 51", () => {
    expect(customerWhatsAppUrl("987654321")).toBe("https://wa.me/51987654321");
    expect(customerWhatsAppUrl("123")).toBeNull();
  });
});
