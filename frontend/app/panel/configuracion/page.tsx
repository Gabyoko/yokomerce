import type { Metadata } from "next";

import { LogoutButton } from "@/features/auth";
import { canUse, ProLock } from "@/features/plans";
import { loadMyStore, loadMyZones, SettingsForm } from "@/features/store-settings";
import { pageTitle } from "@/shared/lib/brand";

export const metadata: Metadata = { title: pageTitle("Mi tienda") };

export default async function SettingsPage({ searchParams }: PageProps<"/panel/configuracion">) {
  const [{ bienvenida }, store, zones] = await Promise.all([searchParams, loadMyStore(), loadMyZones()]);
  return (
    <div className="flex flex-col gap-5">
      <SettingsForm
        key={store.id}
        store={store}
        zones={zones}
        welcome={bienvenida === "1"}
        appearanceLock={
          canUse(store, "customTheme") ? undefined : (
            <ProLock>Elige el color de tu tienda y una foto de portada con el plan Pro.</ProLock>
          )
        }
      />
      {/* En computadora está en el menú lateral */}
      <LogoutButton className="mx-auto w-full max-w-3xl lg:hidden" />
    </div>
  );
}
