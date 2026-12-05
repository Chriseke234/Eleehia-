import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AccountStatus,
  AdminPermission,
  AppRole,
  AuthenticatedActor,
} from "@/types/domain";

/**
 * Resolves the currently authenticated actor from live Supabase Auth.
 * Revision 1.1:
 * - Never falls back to a fictional demo user.
 * - Loads active roles, organisation memberships, account status, and
 *   scoped administrator permissions (when the user holds an admin account).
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
        .select("full_name, email, is_active")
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

  let adminPermissions: AdminPermission[] = [];
  const isAdmin = roles.some(
    (r) =>
      r === "super_admin" ||
      r === "platform_admin" ||
      r === "verification_officer"
  );

  if (isAdmin) {
    try {
      const { data: permRows } = await supabase
        .from("admin_permission_assignments")
        .select("permission_code")
        .eq("user_id", user.id)
        .is("revoked_at", null);

      if (permRows && permRows.length > 0) {
        adminPermissions = permRows.map(
          (row) => row.permission_code as AdminPermission
        );
      }
    } catch {
      // Gracefully ignore if Revision 1.1 admin_permission_assignments table is not yet migrated.
    }
  }

  const accountStatus: AccountStatus =
    profile && profile.is_active === false ? "suspended" : "active";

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
    accountStatus,
    adminPermissions,
    organisations,
    isDemoSession: false,
  };
}
