import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSession } from "../../vitest.setup";
import { ApiError, apiFetch } from "./client";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:8000");
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("window", {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  getSession.mockResolvedValue({ data: { session: null } });
});

describe("apiFetch", () => {
  it("llama a la URL completa con JSON y credenciales", async () => {
    fetchMock.mockResolvedValue(Response.json({ hola: "mundo" }));
    await expect(apiFetch("/public/stores/x")).resolves.toEqual({ hola: "mundo" });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:8000/public/stores/x");
    expect(init).toMatchObject({ credentials: "include", headers: { "Content-Type": "application/json" } });
  });

  it("con sesión envía el token", async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: "token-123" } } });
    fetchMock.mockResolvedValue(Response.json({}));
    await apiFetch("/me/store");
    expect(fetchMock.mock.calls[0]![1].headers).toMatchObject({ Authorization: "Bearer token-123" });
  });

  it("sin sesión no envía Authorization", async () => {
    fetchMock.mockResolvedValue(Response.json({}));
    await apiFetch("/public/stores/x");
    expect(fetchMock.mock.calls[0]![1].headers).not.toHaveProperty("Authorization");
  });

  it("con FormData deja que el navegador ponga el Content-Type", async () => {
    fetchMock.mockResolvedValue(Response.json({}));
    await apiFetch("/me/uploads", { method: "POST", body: new FormData() });
    expect(fetchMock.mock.calls[0]![1].headers).not.toHaveProperty("Content-Type");
  });

  it("respeta method, body y cabeceras propias", async () => {
    fetchMock.mockResolvedValue(Response.json({}));
    await apiFetch("/x", { method: "POST", body: "{}", headers: { "X-Extra": "1" } });
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ method: "POST", body: "{}", headers: { "X-Extra": "1" } });
  });

  it("convierte { error, message } en ApiError y guarda el cuerpo", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "out_of_stock", message: "Sin stock", items: [{ variantId: "v1", available: 0 }] }, { status: 409 }),
    );
    const error = await apiFetch("/x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: "out_of_stock",
      message: "Sin stock",
      body: { items: [{ variantId: "v1", available: 0 }] },
    });
  });

  it("si el error no trae JSON usa valores por defecto", async () => {
    fetchMock.mockResolvedValue(new Response("Internal", { status: 500 }));
    await expect(apiFetch("/x")).rejects.toMatchObject({ status: 500, code: "unknown", message: "Algo salió mal" });
  });

  it("avisa si falta NEXT_PUBLIC_API_URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    await expect(apiFetch("/x")).rejects.toThrow("NEXT_PUBLIC_API_URL");
  });
});

describe("apiDownload", () => {
  it("devuelve el archivo con el nombre que manda la API", async () => {
    const { apiDownload } = await import("./client");
    fetchMock.mockResolvedValue(
      new Response("a,b\n", { headers: { "Content-Disposition": 'attachment; filename="pedidos-x.csv"' } }),
    );
    const file = await apiDownload("/me/orders/export", "pedidos.csv");
    expect(file.filename).toBe("pedidos-x.csv");
    expect(await file.blob.text()).toBe("a,b\n");
  });

  it("sin nombre usa el de respaldo, y los errores son ApiError", async () => {
    const { apiDownload } = await import("./client");
    fetchMock.mockResolvedValueOnce(new Response("x"));
    expect((await apiDownload("/x", "respaldo.csv")).filename).toBe("respaldo.csv");
    fetchMock.mockResolvedValueOnce(Response.json({ error: "plan_required", message: "Es de Pro" }, { status: 403 }));
    await expect(apiDownload("/x", "y.csv")).rejects.toMatchObject({ status: 403, code: "plan_required" });
  });
});
