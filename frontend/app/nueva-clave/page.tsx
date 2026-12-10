import type { Metadata } from "next";

import { NewPasswordForm } from "@/features/auth";
import { pageTitle } from "@/shared/lib/brand";

export const metadata: Metadata = { title: pageTitle("Nueva contraseña"), robots: { index: false } };

export default function NewPasswordPage() {
  return <NewPasswordForm />;
}
