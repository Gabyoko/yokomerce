import type { Metadata } from "next";

import { RecoverForm } from "@/features/auth";
import { pageTitle } from "@/shared/lib/brand";

export const metadata: Metadata = { title: pageTitle("Recupera tu contraseña"), robots: { index: false } };

export default function RecoverPage() {
  return <RecoverForm />;
}
