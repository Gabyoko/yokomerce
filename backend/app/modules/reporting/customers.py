"""
Clientes de la tienda (plan Pro): quién compró, cuántas veces y cuánto gastó.
Se agrupan por celular, que es lo único que identifica al cliente (no crea cuenta).
"""

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.modules.stores.public import Store
from app.modules.subscriptions.public import can_see_customers
from app.shared.errors import LimitReached

from .schemas import CustomerSummary

SEARCH_MAX = 60


def list_customers(session: Session, store: Store, search: str | None = None) -> list[CustomerSummary]:
    """Los que compraron más recientemente primero. Quien solo tiene pedidos cancelados o vencidos no aparece."""
    if not can_see_customers(store.plan, store.plan_expires_at):
        raise LimitReached("La lista de clientes es parte del plan Pro.", code="plan_required")
    rows = session.execute(
        text(
            """
            select customer_phone,
                   (array_agg(customer_name order by created_at desc, number desc))[1],
                   count(*) filter (where status not in ('cancelled', 'expired')),
                   coalesce(sum(total_cents) filter (where status in ('paid', 'preparing', 'delivered')), 0),
                   max(created_at)
            from orders
            where store_id = :store
            group by customer_phone
            having count(*) filter (where status not in ('cancelled', 'expired')) > 0
            order by max(created_at) desc, max(number) desc
            """
        ),
        {"store": store.id},
    )
    customers = [
        CustomerSummary(name=name, phone=phone, orders_count=count, total_cents=int(total), last_order_at=last)
        for phone, name, count, total, last in rows
    ]
    term = (search or "").strip().lower()[:SEARCH_MAX]
    if not term:
        return customers
    digits = "".join(ch for ch in term if ch.isdigit())
    return [c for c in customers if term in c.name.lower() or (digits and digits in c.phone)]
