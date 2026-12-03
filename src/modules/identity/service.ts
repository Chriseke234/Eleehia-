import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole, AuthenticatedActor } from "@/types/domain";

/**
 * Default synthetic actor used ONLY when Supabase credentials are not yet
 * configured in local development, allowing full UI/workflow exploration
 * across all six workspaces.
 */
const DEMO_ACTOR: AuthenticatedActor = {
  userId: "00000000-0000-4000-8000-000000000001",
  email: "amara.okafor@eleehia.demo",
  fullName: "Amara Okafor",
  roles: [
    "patient",
    "caregiver",
    "healthcare_professional",
    "hospital_admin",
    "laboratory_admin",
    "pharmacy_admin",
    "platform_admin",
  ],
  organisations: [
    {
      organisationId: "11111111-1111-4111-8111-111111111101",
      organisationName: "Lagoon Crest Specialist Hospital",
      role: "hospital_admin",
    },
    {
      organisationId: "11111111-1111-4111-8111-111111111103",
      organisationName: "Clina-Lancet Diagnostics Ikeja",
      role: "laboratory_admin",
    },
    {
      organisationId: "11111111-1111-4111-8111-111111111104",
      organisationName: "MedPlus Community Pharmacy Yaba",
      role: "pharmacy_admin",
    },
  ],
  isDemoSession: true,
};

/**
 * Resolves the currently authenticated actor on the server.
 * When Supabase is configured, verifies the live JWT session via `auth.getUser()`
 * and hydrates roles + organisation memberships from PostgreSQL.
 */
export async function getCurrentActor(): Promise<AuthenticatedActor | null> {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return DEMO_ACTOR;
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
