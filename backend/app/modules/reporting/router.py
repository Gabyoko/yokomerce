"""Endpoints de métricas y clientes del panel (SPEC.md, sección 5). Solo leen."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.modules.iam.public import get_current_store
from app.modules.stores.public import Store
from app.shared.db import UnitOfWork, get_uow

from .customers import list_customers
from .queries import get_dashboard_stats
from .schemas import CustomerSummary, DashboardStats

router = APIRouter(tags=["métricas"])


@router.get("/me/stats", response_model=DashboardStats, summary="Métricas de mi tienda")
def get_my_stats(
    store: Annotated[Store, Depends(get_current_store)],
    uow: Annotated[UnitOfWork, Depends(get_uow)],
) -> DashboardStats:
    return get_dashboard_stats(uow.session, store)


@router.get(
    "/me/customers",
    response_model=list[CustomerSummary],
    summary="Mis clientes (plan Pro)",
    responses={403: {"description": '`{ error: "plan_required", message }`'}},
)
def get_my_customers(
    store: Annotated[Store, Depends(get_current_store)],
    uow: Annotated[UnitOfWork, Depends(get_uow)],
    search: str | None = None,
) -> list[CustomerSummary]:
    return list_customers(uow.session, store, search)
