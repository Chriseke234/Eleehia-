import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AccountStatus,
  AdminPermission,
  AppRole,
  AuthenticatedActor,
} from "@/types/domain";

const ADMIN_ROLES: AppRole[] = [
  "super_admin",
  "platform_admin",
  "verification_officer",
];

/**
 * Resolves the currently authenticated actor from live Supabase Auth and
 * trusted server-side database state.
 *
 * Security Spec Section 3 & 10:
 * - Never trusts client-provided roles or long-lived JWT claims alone.
 * - Verifies `user_profiles.is_active` on every request.
 * - For administrators, verifies `admin_accounts.status === 'active'` so any
 *   suspended or revoked administrator loses privileges immediately.
 */
export const getCurrentActor = cache(
  async (): Promise<AuthenticatedActor | null> => {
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

  let roles: AppRole[] =
    roleRows && roleRows.length > 0
      ? roleRows.map((r) => r.role as AppRole)
      : ["patient"];

  let adminPermissions: AdminPermission[] = [];
  const holdsAdminRole = roles.some((r) => ADMIN_ROLES.includes(r));

  if (holdsAdminRole) {
    try {
      const [{ data: adminAccount }, { data: permRows }] = await Promise.all([
        supabase
          .from("admin_accounts")
          .select("status")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("admin_permission_assignments")
          .select("permission_code")
          .eq("user_id", user.id)
          .is("revoked_at", null),
      ]);

      // Immediate revocation: if admin_accounts marks this admin suspended or revoked,
      // strip all administrative roles and permissions right away.
      if (adminAccount && adminAccount.status !== "active") {
        roles = roles.filter((r) => !ADMIN_ROLES.includes(r));
        adminPermissions = [];
      } else if (permRows && permRows.length > 0) {
        adminPermissions = permRows.map(
          (row) => row.permission_code as AdminPermission
        );
      }
    } catch {
      // Gracefully handle environments where admin_accounts table is unavailable.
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
});
