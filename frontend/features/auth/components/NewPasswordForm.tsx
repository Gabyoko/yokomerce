"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { Button, Input, useToast } from "@/shared/ui";

import { updatePassword } from "../api";
import { AuthFailure, PASSWORD_MIN } from "../lib/auth-errors";
import { AuthShell } from "./AuthShell";

type Errors = { password?: string; repeat?: string; form?: string };

/** Nueva contraseña, después de abrir el link del correo (que deja la sesión abierta). */
export function NewPasswordForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [expired, setExpired] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (password.length < PASSWORD_MIN) found.password = `Usa al menos ${PASSWORD_MIN} caracteres.`;
    else if (repeat !== password) found.repeat = "Las dos contraseñas no coinciden.";
    setErrors(found);
    if (found.password || found.repeat) return;

    setSubmitting(true);
    try {
      await updatePassword(password);
    } catch (error) {
      if (!(error instanceof AuthFailure)) console.error("No se pudo cambiar la contraseña", error);
      setSubmitting(false);
      if (error instanceof AuthFailure && error.code === "no_session") setExpired(true);
      setErrors({ form: error instanceof AuthFailure ? error.message : "Algo salió mal. Inténtalo otra vez." });
      return;
    }
    toast({ tone: "success", title: "Listo, cambiamos tu contraseña" });
    router.replace("/panel");
    router.refresh();
  }

  return (
    <AuthShell>
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[26px] leading-tight font-bold tracking-tight">Crea tu nueva contraseña</h1>
          <p className="mt-1 text-[15px] text-ink-muted">La usarás para ingresar a tu tienda desde ahora.</p>
        </div>
        {errors.form && (
          <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger">
            {errors.form}{" "}
            {expired && (
              <Link href="/recuperar" className="font-bold underline">
                Pedir otro link
              </Link>
            )}
          </p>
        )}
        <Input
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          hint={`Al menos ${PASSWORD_MIN} caracteres.`}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors({});
          }}
          error={errors.password}
        />
        <Input
          label="Repite la contraseña"
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => {
            setRepeat(e.target.value);
            setErrors({});
          }}
          error={errors.repeat}
        />
        <Button type="submit" size="lg" fullWidth loading={submitting} className="rounded-[16px]">
          Guardar contraseña
        </Button>
      </form>
    </AuthShell>
  );
}
