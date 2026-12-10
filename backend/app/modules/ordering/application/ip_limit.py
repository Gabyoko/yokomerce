"""
Límite de pedidos por IP (SPEC.md, sección 12, "Seguridad"), además del límite por celular.

Es por tienda: en Perú muchos celulares comparten la misma IP (las operadoras agrupan a sus clientes),
así que un límite global bloquearía a clientes reales. El conteo vive en la memoria del proceso y no
se guarda la IP en la base: se reinicia al reiniciar el servidor. Sirve con un solo proceso (como se
despliega hoy); con varios, cada uno cuenta por su lado.
"""

from collections import deque
from datetime import datetime, timedelta
from threading import Lock

ORDERS_PER_HOUR_PER_IP = 20
WINDOW = timedelta(hours=1)


class IpOrderLimit:
    def __init__(self, limit: int = ORDERS_PER_HOUR_PER_IP, window: timedelta = WINDOW) -> None:
        self.limit = limit
        self.window = window
        self._hits: dict[tuple[str, str], deque[datetime]] = {}
        self._lock = Lock()

    def _recent(self, key: tuple[str, str], now: datetime) -> deque[datetime]:
        hits = self._hits.get(key, deque())
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        return hits

    def allows(self, store_slug: str, ip: str | None, now: datetime) -> bool:
        """¿Esta IP puede hacer otro pedido en esta tienda? Sin IP conocida no se limita."""
        if not ip:
            return True
        with self._lock:
            return len(self._recent((store_slug, ip), now)) < self.limit

    def record(self, store_slug: str, ip: str | None, now: datetime) -> None:
        """Cuenta un pedido creado (los intentos con errores no cuentan)."""
        if not ip:
            return
        with self._lock:
            key = (store_slug, ip)
            hits = self._recent(key, now)
            hits.append(now)
            self._hits[key] = hits
            # Limpieza: quita las claves sin pedidos recientes para que la memoria no crezca
            if len(self._hits) > 10_000:
                for old in [k for k, v in self._hits.items() if not v or now - v[-1] >= self.window]:
                    del self._hits[old]

    def clear(self) -> None:
        with self._lock:
            self._hits.clear()


ip_order_limit = IpOrderLimit()
