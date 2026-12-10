"""Límite de pedidos por IP y por tienda (app/modules/ordering/application/ip_limit.py)."""

from datetime import UTC, datetime, timedelta

from app.modules.ordering.application.ip_limit import IpOrderLimit

NOW = datetime(2026, 11, 9, 15, 0, tzinfo=UTC)


def test_permite_hasta_el_limite_por_hora():
    limit = IpOrderLimit(limit=2)
    for _ in range(2):
        assert limit.allows("ana", "1.1.1.1", NOW)
        limit.record("ana", "1.1.1.1", NOW)
    assert not limit.allows("ana", "1.1.1.1", NOW)


def test_es_por_tienda_y_por_ip():
    limit = IpOrderLimit(limit=1)
    limit.record("ana", "1.1.1.1", NOW)
    assert not limit.allows("ana", "1.1.1.1", NOW)
    assert limit.allows("taller", "1.1.1.1", NOW)
    assert limit.allows("ana", "2.2.2.2", NOW)


def test_despues_de_una_hora_vuelve_a_permitir():
    limit = IpOrderLimit(limit=1)
    limit.record("ana", "1.1.1.1", NOW)
    assert not limit.allows("ana", "1.1.1.1", NOW + timedelta(minutes=59))
    assert limit.allows("ana", "1.1.1.1", NOW + timedelta(hours=1))


def test_sin_ip_no_limita():
    limit = IpOrderLimit(limit=1)
    limit.record("ana", None, NOW)
    assert limit.allows("ana", None, NOW)
