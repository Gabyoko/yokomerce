"""
Exportar pedidos a un archivo que abre Excel (plan Pro, SPEC.md, sección 10).

CSV en UTF-8 con BOM (para que Excel lea bien las tildes y la ñ), separado por comas y con montos en
soles con punto decimal (formato es-PE). Una fila por pedido, de los creados entre dos fechas de Lima.
"""

import csv
import io
from dataclasses import dataclass
from datetime import date, timedelta

from app.modules.stores.public import Store
from app.modules.subscriptions.public import can_export_orders
from app.shared.db import UnitOfWork
from app.shared.domain.time import LIMA, today_in_lima, utc_now
from app.shared.errors import LimitReached
from app.shared.validation import FieldErrors

from ..domain.order import Order
from ..infrastructure import repository

MAX_DAYS = 366
STATUS = {
    "new": "Nuevo",
    "paid": "Pagado",
    "preparing": "Preparando",
    "delivered": "Entregado",
    "cancelled": "Cancelado",
    "expired": "Vencido",
}
FULFILLMENT = {"delivery": "Delivery", "pickup": "Recojo en tienda", "shipping": "Envío"}
PAYMENT = {"yape": "Yape", "plin": "Plin", "cash": "Efectivo", "transfer": "Transferencia"}
HEADERS = [
    "Número",
    "Fecha",
    "Hora",
    "Estado",
    "Cliente",
    "Celular",
    "Entrega",
    "Distrito o ciudad",
    "Dirección",
    "Referencia",
    "Fecha de entrega",
    "Pago",
    "Productos",
    "Subtotal (S/)",
    "Envío (S/)",
    "Total (S/)",
    "Pagado el",
    "Nota interna",
]
# Excel ejecuta como fórmula un texto que empieza con estos caracteres: lo que escribió un cliente
# (su nombre, una dedicatoria) nunca debe convertirse en fórmula al abrir el archivo
FORMULA_START = ("=", "+", "-", "@", "\t", "\r")


@dataclass(frozen=True)
class ExportFile:
    filename: str
    content: bytes


def _parse_range(start: str | None, end: str | None) -> tuple[date, date]:
    """Por defecto, del 1 del mes a hoy (en Lima)."""
    today = today_in_lima(utc_now())
    errors = FieldErrors()
    parsed: dict[str, date] = {}
    for key, value, default in (("from", start, today.replace(day=1)), ("to", end, today)):
        if not value:
            parsed[key] = default
            continue
        try:
            parsed[key] = date.fromisoformat(value)
        except ValueError:
            errors.add(key, "Elige una fecha válida.")
    errors.throw_if_any("Revisa las fechas.")
    if parsed["from"] > parsed["to"]:
        errors.add("to", "La fecha final debe ser igual o posterior a la inicial.")
    elif parsed["to"] - parsed["from"] > timedelta(days=MAX_DAYS):
        errors.add("from", "Elige un rango de hasta un año.")
    errors.throw_if_any("Revisa las fechas.")
    return parsed["from"], parsed["to"]


def _cell(value: object) -> str:
    text = "" if value is None else str(value)
    return "'" + text if text.startswith(FORMULA_START) else text


def _soles(cents: int | None) -> str:
    return "" if cents is None else f"{cents / 100:.2f}"


def _items(order: Order) -> str:
    lines = []
    for item in order.items:
        line = f"{item.quantity} x {item.product_name}"
        if item.variant_label:
            line += f" ({item.variant_label})"
        if item.custom_values:
            line += " [" + ", ".join(f"{k}: {v}" for k, v in item.custom_values.items()) + "]"
        lines.append(line)
    return "; ".join(lines)


def _row(order: Order) -> list[str]:
    created = order.created_at.astimezone(LIMA)
    fulfillment = order.fulfillment
    fee = order.delivery_fee
    if fee is not None:
        fee_text = _soles(fee.cents)
    else:
        fee_text = "" if fulfillment.type.value == "pickup" else "A coordinar"
    paid = order.paid_at.astimezone(LIMA).strftime("%Y-%m-%d %H:%M") if order.paid_at else ""
    values = [
        order.number,
        created.strftime("%Y-%m-%d"),
        created.strftime("%H:%M"),
        STATUS[order.status.value],
        order.customer_name,
        order.customer_phone,
        FULFILLMENT[fulfillment.type.value],
        fulfillment.zone_name or fulfillment.city,
        fulfillment.address,
        fulfillment.reference,
        order.delivery_date.isoformat() if order.delivery_date else "",
        PAYMENT[order.payment_method.value],
        _items(order),
        _soles(order.subtotal.cents),
        fee_text,
        _soles(order.total.cents),
        paid,
        order.notes,
    ]
    return [_cell(value) for value in values]


def export_orders(uow: UnitOfWork, store: Store, start: str | None, end: str | None) -> ExportFile:
    if not can_export_orders(store.plan, store.plan_expires_at):
        raise LimitReached("Exportar tus pedidos es parte del plan Pro.", code="plan_required")
    first, last = _parse_range(start, end)
    orders = [
        order
        for order in repository.list_for_store(uow.session, store.id, None)
        if first <= order.created_at.astimezone(LIMA).date() <= last
    ]
    orders.sort(key=lambda order: order.number)

    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\r\n")
    writer.writerow(HEADERS)
    writer.writerows(_row(order) for order in orders)
    return ExportFile(
        filename=f"pedidos-{store.slug}-{first.isoformat()}-a-{last.isoformat()}.csv",
        content=buffer.getvalue().encode("utf-8-sig"),
    )
