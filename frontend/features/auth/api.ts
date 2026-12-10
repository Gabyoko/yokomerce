/*
 * Sesión del dueño con Supabase Auth: correo y contraseña (SPEC.md, sección 5, "Sesión").
 * Supabase guarda la sesión en cookies y apiFetch manda su token al back.
 */
import { browserSupabase } from "@/shared/lib/supabase";
import { SITE_URL } from "@/shared/lib/site";

import { AuthFailure, authErrorMessage, isExistingAccount } from "./lib/auth-errors";

function fail(error: { code?: string; status?: number; name?: string }): never {
  throw new AuthFailure(error.code ?? "unknown", authErrorMessage(error));
}

/** Correo de la sesión actual, o null si no hay sesión. */
export async function currentEmail(): Promise<string | null> {
  const { data } = await (await browserSupabase()).auth.getSession();
  return data.session?.user.email ?? null;
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await (await browserSupabase()).auth.signInWithPassword({ email: email.trim(), password });
  if (error) fail(error);
}

/**
 * Registro: crea la cuenta y deja la sesión iniciada. Si el correo ya tiene cuenta (por ejemplo, un
 * registro anterior que no llegó a crear la tienda), entra con la misma contraseña.
 */
export async function createAccount(email: string, password: string): Promise<void> {
  const { data, error } = await (await browserSupabase()).auth.signUp({
    email: email.trim(),
    password,
    // Con "Confirm email" activo: el link del correo vuelve al registro para terminar de crear la tienda
    options: { emailRedirectTo: `${SITE_URL}/auth/confirm?next=/registro` },
  });
  // Con "Confirm email" activo, Supabase no avisa que el correo existe: devuelve un usuario sin identidades
  const exists = error ? isExistingAccount(error) : data.user?.identities?.length === 0;
  if (exists) {
    try {
      await signIn(email, password);
    } catch (signInError) {
      if (signInError instanceof AuthFailure && signInError.code === "invalid_credentials") {
        throw new AuthFailure("email_in_use", "Ya existe una cuenta con este correo. Si es tuya, ingresa con tu contraseña.");
      }
      throw signInError;
    }
    return;
  }
  if (error) fail(error);
  if (!data.session) {
    throw new AuthFailure("confirm_email", "Te enviamos un correo para confirmar tu cuenta.");
  }
}

export async function signOut(): Promise<void> {
  await (await browserSupabase()).auth.signOut();
}

/**
 * "Olvidé mi contraseña": Supabase manda un correo con un link que lleva a /nueva-clave con sesión.
 * Responde igual exista o no la cuenta, para no revelar qué correos están registrados.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await (await browserSupabase()).auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${SITE_URL}/auth/confirm?next=/nueva-clave`,
  });
  if (error) fail(error);
}

/** Cambia la contraseña de la sesión actual (después de abrir el link del correo). */
export async function updatePassword(password: string): Promise<void> {
  const supabase = await browserSupabase();
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new AuthFailure("no_session", "El link venció o ya se usó. Pide uno nuevo.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) fail(error);
}
