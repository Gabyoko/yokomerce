"""IP real detrás del proxy del hosting (app/shared/client_ip.py)."""

from types import SimpleNamespace

import pytest

from app.shared import client_ip as module


def request(forwarded: str | None, peer: str = "10.0.0.1"):
    headers = {} if forwarded is None else {"x-forwarded-for": forwarded}
    return SimpleNamespace(headers=headers, client=SimpleNamespace(host=peer))


@pytest.fixture
def hops(monkeypatch):
    def set_hops(value: int):
        monkeypatch.setattr(module, "get_settings", lambda: SimpleNamespace(trusted_proxy_hops=value))

    return set_hops


def test_sin_proxy_usa_la_conexion(hops):
    hops(0)
    assert module.client_ip(request("1.1.1.1")) == "10.0.0.1"


def test_con_un_proxy_usa_la_ip_que_agrego_el_proxy(hops):
    hops(1)
    assert module.client_ip(request("200.48.1.7")) == "200.48.1.7"


def test_no_se_puede_inventar_la_ip(hops):
    # El cliente manda su propia cabecera; el proxy agrega la IP real al final
    hops(1)
    assert module.client_ip(request("6.6.6.6, 200.48.1.7")) == "200.48.1.7"


def test_sin_cabecera_usa_la_conexion(hops):
    hops(1)
    assert module.client_ip(request(None)) == "10.0.0.1"
