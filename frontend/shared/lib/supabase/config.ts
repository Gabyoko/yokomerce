/*
 * Datos públicos del proyecto de Supabase Auth (SPEC.md, sección 5, "Sesión").
 * Se escriben completos (process.env.NEXT_PUBLIC_...) para que Next.js los incluya en el navegador.
 */
const MISSING = "Falta NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local (ver .env.example).";

export function supabaseConfig(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error(MISSING);
  return { url, key };
}
