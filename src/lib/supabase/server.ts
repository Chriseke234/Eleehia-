import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

type CookieToSet = {
  name: string;
  value: string;
  options?: CookieOptions;
};

/**
 * Creates a cookie-aware server-side Supabase client for Server Components,
 * Route Handlers, and Server Actions.
 */
export async function createSupabaseServerClient() {
  const { url, anonKey, configured } = getSupabaseEnv();
  if (!configured) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }: CookieToSet) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component read-only cookie context; middleware handles refresh.
        }
      },
    },
  });
}

/**
 * Server-only privileged Supabase client for verified payment webhooks,
 * double-entry ledger postings, and super-admin governance operations.
 * Revision 1.1 Section 10: Service-role credentials remain strictly server-side
 * and must NEVER be exposed to browser code or public env variables.
 */
export function createSupabaseAdminClient() {
  const { url } = getSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
