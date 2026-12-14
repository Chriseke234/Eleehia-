import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";
import { clearAllOfflineHealthData } from "@/lib/sync/offline-sync";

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

/**
 * Clears local offline PHI snapshots/outbox and signs out of Supabase Auth.
 * Shared across WorkspaceShell, PublicNavbar, and HealthIntelligenceWorkspace.
 */
export async function signOutClientSession(): Promise<void> {
  await clearAllOfflineHealthData();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}
