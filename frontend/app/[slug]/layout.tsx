import { Suspense } from "react";

import { StoreBranding, StoreTheme } from "@/features/catalog";
import { StoreShell } from "@/shared/ui/layout";

export default function StoreLayout({ children, params }: LayoutProps<"/[slug]">) {
  return (
    <StoreShell
      footer={
        <Suspense>
          <StoreBranding params={params} />
        </Suspense>
      }
    >
      {/* Color de la tienda (plan Pro) */}
      <Suspense>
        <StoreTheme params={params} />
      </Suspense>
      {children}
    </StoreShell>
  );
}
