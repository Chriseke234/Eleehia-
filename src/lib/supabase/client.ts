import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

/**
 * Creates a browser-side Supabase client for Auth and public reads.
 * Sensitive business logic and privileged writes MUST happen server-side.
 */
export function createSupabaseBrowserClient() {
  const { url, anonKey, configured } = getSupabaseEnv();
  if (!configured) {
    return null;
  }
  return createBrowserClient(url, anonKey);
}
