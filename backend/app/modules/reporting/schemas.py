"""Esquemas de reporting: coinciden campo por campo con frontend/shared/types/dashboard.ts y customer.ts."""

from datetime import datetime

from pydantic import Field

from app.shared.schemas import CamelModel


class TopProduct(CamelModel):
    name: str
    units: int


class DashboardStats(CamelModel):
    orders_today: int
    pending_confirmation: int
    sales_week_cents: int
    orders_week: int
    average_ticket_cents: int
    low_stock_count: int
    top_products: list[TopProduct]


class CustomerSummary(CamelModel):
    """Un cliente de la tienda, agrupado por celular (frontend/shared/types/customer.ts)."""

    name: str = Field(description="El nombre de su pedido más reciente")
    phone: str = Field(description='9 dígitos: "912345678"')
    orders_count: int = Field(description="Pedidos sin contar cancelados ni vencidos")
    total_cents: int = Field(description="Suma de sus pedidos pagados (pagado, preparando o entregado)")
    last_order_at: datetime
