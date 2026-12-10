import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * true si la página se abrió con ?link=vencido (lo manda /auth/confirm cuando el link del correo
 * ya no sirve). En el servidor es false; en el navegador se lee la dirección sin desajustes al hidratar.
 */
export function useExpiredLink(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("link") === "vencido",
    () => false,
  );
}
