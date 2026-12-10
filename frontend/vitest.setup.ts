import { vi } from "vitest";

/*
 * En las pruebas no hay Supabase real: la sesión del navegador se simula vacía.
 * Una prueba que necesite sesión cambia lo que devuelve getSession (ver shared/api/client.test.ts).
 */
export const getSession = vi.fn(async () => ({ data: { session: null as { access_token: string } | null } }));

vi.mock("@/shared/lib/supabase/browser", () => ({ browserClient: () => ({ auth: { getSession } }) }));
