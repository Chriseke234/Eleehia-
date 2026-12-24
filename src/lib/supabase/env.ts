/**
 * Supabase environment configuration checker.
 * Supports both legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` and newer Supabase
 * publishable key variable names (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
 * `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`) used by the Vercel integration.
 */

function resolvePublicKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
}

export function isSupabaseConfigured(): boolean {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const anonKey = resolvePublicKey();
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase-anon-key")
  );
}

export function getSupabaseEnv() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const anonKey = resolvePublicKey();
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();

  return {
    url,
    anonKey,
    serviceRoleKey,
    configured: isSupabaseConfigured(),
  };
}
