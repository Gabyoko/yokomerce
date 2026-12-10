/*
 * Cliente HTTP único (SPEC.md, sección 5). Ningún otro archivo hace fetch a la API.
 * Funciona en componentes de servidor y de cliente.
 * Envía el token de la sesión de Supabase (si hay) y convierte los errores { error, message } en ApiError.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    /** Cuerpo completo de la respuesta de error, ej. { error, message, items } en out_of_stock. */
    public body: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await request(path, init);
  return res.json() as Promise<T>;
}

/** Descarga un archivo de la API (ej. exportar pedidos). El nombre sale de Content-Disposition. */
export async function apiDownload(path: string, fallbackName: string): Promise<{ blob: Blob; filename: string }> {
  const res = await request(path, {});
  const match = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "");
  return { blob: await res.blob(), filename: match?.[1] ?? fallbackName };
}

/** Hace la petición con la sesión y convierte los errores { error, message } en ApiError. */
async function request(path: string, init: RequestInit): Promise<Response> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) throw new Error("Falta NEXT_PUBLIC_API_URL. Cópiala de .env.example a .env.local.");

  // Con FormData (subir fotos) el navegador pone su propio Content-Type con el separador
  const contentType: Record<string, string> = init.body instanceof FormData ? {} : { "Content-Type": "application/json" };
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...contentType, ...(await authHeaders()), ...(init.headers as Record<string, string>) },
    credentials: "include",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    throw new ApiError(
      res.status,
      typeof body.error === "string" ? body.error : "unknown",
      typeof body.message === "string" ? body.message : "Algo salió mal",
      body,
    );
  }
  return res;
}

/** Sesión del dueño: { "Authorization": "Bearer <token>" } de Supabase, o nada si no hay sesión. */
async function authHeaders(): Promise<Record<string, string>> {
  const token = await sessionToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Token de la sesión de Supabase, o undefined si no hay sesión. El back verifica su firma;
 * aquí solo se lee. Imports dinámicos: cada lado carga solo su cliente.
 */
async function sessionToken(): Promise<string | undefined> {
  const supabase =
    typeof window === "undefined"
      ? await (await import("@/shared/lib/supabase/server")).serverSupabase()
      : await (await import("@/shared/lib/supabase")).browserSupabase();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}
