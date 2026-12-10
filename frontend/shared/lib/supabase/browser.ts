import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseConfig } from "./config";

let client: SupabaseClient | undefined;

/** Cliente de Supabase en el navegador. Guarda la sesión en cookies para que el servidor también la lea. */
export function browserClient(): SupabaseClient {
  if (!client) {
    const { url, key } = supabaseConfig();
    client = createBrowserClient(url, key);
  }
  return client;
}
