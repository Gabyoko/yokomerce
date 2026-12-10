import { storeTheme } from "@/features/plans";
import { BRAND_COLORS } from "@/shared/lib/brand-colors";

import { loadCatalog } from "../queries";

/**
 * Color de la tienda (plan Pro): cambia las variables del color principal en toda la página de la tienda.
 * Los valores salen de la paleta fija, nunca de un texto que escribió alguien. Va dentro de un Suspense.
 */
export async function StoreTheme({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await loadCatalog(slug).then(
    (catalog) => catalog.store,
    () => null,
  );
  const color = store ? storeTheme(store).brandColor : null;
  if (!color) return null;
  const { primary, hover, soft } = BRAND_COLORS[color];
  return (
    <style>{`:root{--color-primary:${primary};--color-primary-hover:${hover};--color-primary-soft:${soft}}`}</style>
  );
}
