"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";

import { Button, Input } from "@/shared/ui";

import { requestPasswordReset } from "../api";
import { useExpiredLink } from "../hooks/useExpiredLink";
import { AuthFailure } from "../lib/auth-errors";
import { AuthShell } from "./AuthShell";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** "Olvidé mi contraseña": pide el correo y Supabase envía un link a /nueva-clave. */
export function RecoverForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const expired = useExpiredLink();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Escribe un correo válido, por ejemplo ana@gmail.com.");
      return;
    }
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (failure) {
      if (!(failure instanceof AuthFailure)) console.error("No se pudo pedir el link", failure);
      setError(failure instanceof AuthFailure ? failure.message : "Algo salió mal. Inténtalo otra vez.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <AuthShell>
        <div className="flex flex-col items-center gap-3 pt-6 text-center">
          <span className="flex size-18 items-center justify-center rounded-full bg-whatsapp-soft text-whatsapp">
            <MailCheck aria-hidden size={34} />
          </span>
          <h1 className="font-display text-[26px] font-bold tracking-tight">Revisa tu correo</h1>
          <p className="text-[15px] text-ink-muted">
            Si <span className="font-semibold text-ink">{email.trim()}</span> tiene una cuenta, te llegará un link para crear una contraseña
            nueva. Revisa también la carpeta de spam.
          </p>
          <Link href="/ingresar" className="mt-2 font-semibold text-primary hover:text-primary-hover">
            Volver a ingresar
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[26px] leading-tight font-bold tracking-tight">¿Olvidaste tu contraseña?</h1>
          <p className="mt-1 text-[15px] text-ink-muted">Escribe tu correo y te enviamos un link para crear una nueva.</p>
        </div>
        {expired && (
          <p role="alert" className="rounded-control bg-warning-soft px-3.5 py-3 text-sm font-medium text-warning">
            Ese link venció o ya se usó. Pide uno nuevo.
          </p>
        )}
        <Input
          label="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="ana@gmail.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(undefined);
          }}
          error={error}
        />
        <Button type="submit" size="lg" fullWidth loading={submitting} className="rounded-[16px]">
          Enviarme el link
        </Button>
        <p className="text-center text-sm text-ink-muted">
          ¿La recordaste?{" "}
          <Link href="/ingresar" className="font-semibold text-primary hover:text-primary-hover">
            Ingresa
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
