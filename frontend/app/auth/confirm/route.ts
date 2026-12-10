import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";

import { safeEmailLinkPath } from "@/features/auth";
import { serverSupabase } from "@/shared/lib/supabase/server";

/*
 * Los links de los correos de Supabase llegan aquí (confirmar la cuenta y cambiar la contraseña).
 * Abre la sesión y lleva a `next` (solo páginas propias). Acepta los dos formatos de link:
 * - ?token_hash=…&type=… (plantillas de correo de Supabase cambiadas: funciona aunque el correo
 *   se abra en otro navegador o en el celular)
 * - ?code=… (plantillas por defecto: solo funciona en el mismo navegador donde se pidió)
 */
const OTP_TYPES: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeEmailLinkPath(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await serverSupabase();
  let ok = false;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }

  const url = request.nextUrl.clone();
  url.search = "";
  if (ok) {
    const [pathname, query] = next.split("?");
    url.pathname = pathname!;
    url.search = query ? `?${query}` : "";
  } else {
    url.pathname = next === "/nueva-clave" ? "/recuperar" : "/ingresar";
    url.searchParams.set("link", "vencido");
  }
  return NextResponse.redirect(url);
}
