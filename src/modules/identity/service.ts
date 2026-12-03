import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole, AuthenticatedActor } from "@/types/domain";

/**
 * Resolves the currently authenticated actor from live Supabase Auth.
 * Never falls back to a fictional demo user — unauthenticated requests
 * receive `null` and are redirected to `/login` by workspace layouts.
 */
export async function getCurrentActor(): Promise<AuthenticatedActor | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const [{ data: profile }, { data: roleRows }, { data: orgRows }] =
    await Promise.all([
      supabase
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .is("revoked_at", null),
      supabase
        .from("organisation_members")
        .select("organisation_id, role, organisations(name)")
        .eq("user_id", user.id)
        .eq("is_active", true),
    ]);

  const roles: AppRole[] =
    roleRows && roleRows.length > 0
      ? roleRows.map((r) => r.role as AppRole)
      : ["patient"];

  const organisations = (orgRows ?? []).map((row) => {
    const orgRel = row.organisations as
      | { name?: string }
      | Array<{ name?: string }>
      | null;
    const orgName = Array.isArray(orgRel)
      ? orgRel[0]?.name ?? "Institution"
      : orgRel?.name ?? "Institution";
    return {
      organisationId: row.organisation_id as string,
      organisationName: orgName,
      role: row.role as AppRole,
    };
  });

  return {
    userId: user.id,
    email: profile?.email ?? user.email ?? "",
    fullName:
      profile?.full_name ??
      (user.user_metadata?.full_name as string | undefined) ??
      "Eleehia Member",
    roles,
    organisations,
    isDemoSession: false,
  };
}
