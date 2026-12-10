"""
IP real de quien hace una petición, para el límite de pedidos por IP.

Detrás del proxy de un hosting, la conexión viene del proxy y la IP del cliente llega en la cabecera
X-Forwarded-For ("ip-que-dice-el-cliente, ..., ip-real"). Cada proxy AGREGA al final la IP que vio, así que
la confiable es la que agregó el último proxy nuestro: la n-ésima desde el final (n = TRUSTED_PROXY_HOPS).
Lo de la izquierda lo puede escribir cualquiera, por eso no sirve (uvicorn --proxy-headers con "*" toma
justo esa).
"""

from fastapi import Request

from app.config import get_settings


def client_ip(request: Request) -> str | None:
    hops = get_settings().trusted_proxy_hops
    if hops > 0:
        forwarded = [part.strip() for part in request.headers.get("x-forwarded-for", "").split(",") if part.strip()]
        if len(forwarded) >= hops:
            return forwarded[-hops]
    return request.client.host if request.client else None
