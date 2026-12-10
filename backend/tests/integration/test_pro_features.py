"""Funciones del plan Pro: exportar pedidos, lista de clientes y color de la tienda (SPEC.md, sección 10)."""

import csv
import io

from sqlalchemy import text

from app.shared.domain.time import today_in_lima, utc_now
from tests.integration.test_panel import DA, TN, auth, new_order
from tests.integration.test_public_api import order_body, phone


def read_csv(response) -> list[list[str]]:
    assert response.content.startswith(b"\xef\xbb\xbf"), "sin BOM, Excel no lee bien las tildes"
    return list(csv.reader(io.StringIO(response.content.decode("utf-8-sig"))))


# --- Exportar pedidos ---


def test_exporta_los_pedidos_del_rango_en_csv(client, fresh):
    order = new_order(client)
    today = today_in_lima(utc_now()).isoformat()
    response = client.get(f"/me/orders/export?from={today}&to={today}", headers=auth())

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert f'filename="pedidos-{DA}-{today}-a-{today}.csv"' in response.headers["content-disposition"]
    rows = read_csv(response)
    assert rows[0][:4] == ["Número", "Fecha", "Hora", "Estado"]
    row = next(r for r in rows[1:] if r[0] == str(order["number"]))
    assert row[3] == "Nuevo" and row[4] == "María López" and row[6] == "Delivery"
    assert row[12] == "2 x Alfajores x12"
    assert row[15] == f"{order['totalCents'] / 100:.2f}"
    # Solo los de hoy: todas las filas tienen la fecha de hoy
    assert {r[1] for r in rows[1:]} == {today}


def test_exportar_sin_fechas_usa_el_mes_actual(client, fresh):
    response = client.get("/me/orders/export", headers=auth())
    today = today_in_lima(utc_now())
    assert response.status_code == 200
    assert f"-{today.replace(day=1).isoformat()}-a-{today.isoformat()}.csv" in response.headers["content-disposition"]


def test_exportar_no_convierte_nombres_en_formulas(client, fresh):
    client.post("/public/orders", json=order_body(customer={"name": "=HYPERLINK(1)", "phone": phone()}))
    rows = read_csv(client.get("/me/orders/export", headers=auth()))
    assert any(r[4] == "'=HYPERLINK(1)" for r in rows[1:])
    assert not any(r[4].startswith("=") for r in rows[1:])


def test_exportar_valida_las_fechas(client, fresh):
    bad = client.get("/me/orders/export?from=ayer", headers=auth())
    assert bad.status_code == 400 and "from" in bad.json()["fields"]
    reversed_range = client.get("/me/orders/export?from=2026-05-10&to=2026-05-01", headers=auth())
    assert reversed_range.status_code == 400 and "to" in reversed_range.json()["fields"]
    too_long = client.get("/me/orders/export?from=2024-01-01&to=2026-01-01", headers=auth())
    assert too_long.status_code == 400 and "from" in too_long.json()["fields"]


def test_exportar_solo_trae_pedidos_de_mi_tienda(client, fresh):
    new_order(client)  # pedido de Dulces de Ana
    rows = read_csv(client.get("/me/orders/export?from=2020-01-01&to=2020-12-31", headers=auth(TN)))
    assert rows[1:] == []
    rows = read_csv(client.get("/me/orders/export", headers=auth(TN)))
    assert not any("Alfajores" in r[12] for r in rows[1:])


def test_exportar_es_de_pro(client, fresh, enforced):
    response = client.get("/me/orders/export", headers=auth())
    assert response.status_code == 403 and response.json()["error"] == "plan_required"


def test_exportar_necesita_sesion(client, fresh):
    assert client.get("/me/orders/export").status_code == 401


# --- Clientes ---


def test_clientes_agrupados_por_celular(client, fresh):
    number = phone()
    first = new_order(client, customer={"name": "Rosa", "phone": number})
    client.post(f"/me/orders/{first['id']}/confirm-payment", headers=auth())
    new_order(client, customer={"name": "Rosa Quispe", "phone": number})

    customers = client.get("/me/customers", headers=auth()).json()
    rosa = next(c for c in customers if c["phone"] == number)
    # El nombre más reciente; dos pedidos; solo suma el que está pagado
    assert rosa == {
        "name": "Rosa Quispe",
        "phone": number,
        "ordersCount": 2,
        "totalCents": first["totalCents"],
        "lastOrderAt": rosa["lastOrderAt"],
    }
    # El más reciente primero
    assert customers[0]["phone"] == number


def test_clientes_sin_pedidos_validos_no_aparecen(client, fresh):
    number = phone()
    order = new_order(client, customer={"name": "Lucho", "phone": number})
    client.post(f"/me/orders/{order['id']}/cancel", headers=auth())
    assert all(c["phone"] != number for c in client.get("/me/customers", headers=auth()).json())


def test_buscar_clientes_por_nombre_o_celular(client, fresh):
    number = phone()
    new_order(client, customer={"name": "Carmela Ríos", "phone": number})
    by_name = client.get("/me/customers?search=carmela", headers=auth()).json()
    by_phone = client.get(f"/me/customers?search={number[-4:]}", headers=auth()).json()
    assert [c["phone"] for c in by_name] == [number]
    assert number in [c["phone"] for c in by_phone]


def test_clientes_solo_de_mi_tienda(client, fresh):
    number = phone()
    new_order(client, customer={"name": "Solo Ana", "phone": number})
    assert all(c["phone"] != number for c in client.get("/me/customers", headers=auth(TN)).json())


def test_clientes_es_de_pro(client, fresh, enforced):
    response = client.get("/me/customers", headers=auth())
    assert response.status_code == 403 and response.json()["error"] == "plan_required"


# --- Color y portada ---


def test_elegir_el_color_de_la_tienda(client, fresh):
    response = client.patch("/me/store", json={"brandColor": "vino"}, headers=auth())
    assert response.status_code == 200 and response.json()["brandColor"] == "vino"
    # El catálogo público también lo trae
    assert client.get(f"/public/stores/{DA}").json()["store"]["brandColor"] == "vino"
    # null vuelve al color de Yokomerce
    assert client.patch("/me/store", json={"brandColor": None}, headers=auth()).json()["brandColor"] is None


def test_solo_colores_de_la_paleta(client, fresh):
    for value in ["#ff0000", "red", "VINO", "", 3]:
        response = client.patch("/me/store", json={"brandColor": value}, headers=auth())
        assert response.status_code == 400, value
        assert "brandColor" in response.json()["fields"]


def test_color_y_portada_son_de_pro(client, fresh, enforced):
    for patch in [{"brandColor": "azul"}, {"coverUrl": "http://localhost:8000/uploads/x.webp"}]:
        response = client.patch("/me/store", json=patch, headers=auth())
        assert response.status_code == 403 and response.json()["error"] == "plan_required", patch


def test_sin_pro_se_conserva_o_se_quita_lo_que_ya_tenia(client, fresh, enforced):
    with fresh.begin() as connection:
        connection.execute(
            text("update stores set brand_color = 'vino', cover_url = 'http://x/portada.webp' where slug = :s"),
            {"s": DA},
        )
    # Guardar la configuración con los mismos valores no falla (no se borra nada al vencer el plan)
    same = client.patch(
        "/me/store", json={"brandColor": "vino", "coverUrl": "http://x/portada.webp", "city": "Lima"}, headers=auth()
    )
    assert same.status_code == 200
    # Y se pueden quitar
    removed = client.patch("/me/store", json={"brandColor": None, "coverUrl": None}, headers=auth())
    assert removed.status_code == 200 and removed.json()["brandColor"] is None and removed.json()["coverUrl"] is None
