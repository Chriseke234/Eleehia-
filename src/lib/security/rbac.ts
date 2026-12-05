import type {
  AdminPermission,
  AppRole,
  AuthenticatedActor,
  WorkspaceId,
} from "@/types/domain";

/**
 * Server-side Role-Based & Resource-Based Access Control (Revision 1.1).
 *
 * Security Invariants:
 * 1. A user may legitimately hold multiple roles (e.g., doctor + patient),
 *    but each workspace requires explicit role authorisation.
 * 2. Patients NEVER gain access to /doctor, /hospital, /laboratory, /pharmacy, or /admin.
 * 3. Platform administrators & super administrators do NOT automatically gain
 *    unrestricted access to clinical records.
 * 4. Hospital membership does NOT automatically grant access to every patient record.
 */

const WORKSPACE_ROLE_MAP: Record<WorkspaceId, AppRole[]> = {
  patient: ["patient", "caregiver"],
  professional: ["healthcare_professional"],
  hospital: ["hospital_owner", "hospital_admin", "hospital_staff"],
  laboratory: ["laboratory_admin", "laboratory_staff"],
  pharmacy: ["pharmacy_admin", "pharmacy_staff"],
  admin: ["super_admin", "platform_admin", "verification_officer"],
};

export const WORKSPACE_ENTRY_ROUTES: Record<WorkspaceId, string> = {
  patient: "/login",
  professional: "/doctor/onboarding",
  hospital: "/hospital/onboarding",
  laboratory: "/login",
  pharmacy: "/login",
  admin: "/admin/login",
};

export const WORKSPACE_HOME_ROUTES: Record<WorkspaceId, string> = {
  patient: "/patient",
  professional: "/doctor",
  hospital: "/hospital",
  laboratory: "/laboratory",
  pharmacy: "/pharmacy",
  admin: "/admin",
};

export function canAccessWorkspace(
  roles: AppRole[],
  workspace: WorkspaceId
): boolean {
  const allowed = WORKSPACE_ROLE_MAP[workspace];
  return roles.some((role) => allowed.includes(role));
}

export function getAccessibleWorkspaces(roles: AppRole[]): WorkspaceId[] {
  return (Object.keys(WORKSPACE_ROLE_MAP) as WorkspaceId[]).filter((ws) =>
    canAccessWorkspace(roles, ws)
  );
}

/**
 * Returns the safest default home route for an authenticated user based on their roles.
 * Used when redirecting away from an unauthorised portal URL.
 */
export function getDefaultHomeRoute(roles: AppRole[]): string {
  const accessible = getAccessibleWorkspaces(roles);
  if (accessible.includes("patient")) return "/patient";
  if (accessible.includes("professional")) return "/doctor";
  if (accessible.includes("hospital")) return "/hospital";
  if (accessible.includes("laboratory")) return "/laboratory";
  if (accessible.includes("pharmacy")) return "/pharmacy";
  if (accessible.includes("admin")) return "/admin";
  return "/login";
}

export function isSuperAdmin(actor: AuthenticatedActor): boolean {
  return actor.roles.includes("super_admin");
}

export function isPlatformAdministrator(actor: AuthenticatedActor): boolean {
  return (
    actor.roles.includes("super_admin") ||
    actor.roles.includes("platform_admin") ||
    actor.roles.includes("verification_officer")
  );
}

/**
 * Checks whether an administrator holds a specific scoped permission.
 * Super administrators hold all governance permissions; delegated admins
 * only hold explicitly assigned permissions.
 */
export function hasAdminPermission(
  actor: AuthenticatedActor,
  permission: AdminPermission
): boolean {
  if (actor.accountStatus === "suspended") return false;
  if (isSuperAdmin(actor)) return true;
  if (!isPlatformAdministrator(actor)) return false;
  return (actor.adminPermissions ?? []).includes(permission);
}

/**
 * Evaluates full portal access for an actor (authentication + active status + role).
 */
export function evaluatePortalAccess(
  actor: AuthenticatedActor | null,
  workspace: WorkspaceId
):
  | { allowed: true; actor: AuthenticatedActor }
  | {
      allowed: false;
      reason: "unauthenticated" | "account_suspended" | "forbidden_role";
      redirectTo: string;
    } {
  if (!actor) {
    return {
      allowed: false,
      reason: "unauthenticated",
      redirectTo: WORKSPACE_ENTRY_ROUTES[workspace],
    };
  }

  if (actor.accountStatus === "suspended") {
    return {
      allowed: false,
      reason: "account_suspended",
      redirectTo: "/login?status=suspended",
    };
  }

  if (!canAccessWorkspace(actor.roles, workspace)) {
    return {
      allowed: false,
      reason: "forbidden_role",
      redirectTo: `${getDefaultHomeRoute(actor.roles)}?access=denied`,
    };
  }

  return { allowed: true, actor };
}

/**
 * Enforces explicit permission check for accessing a patient's clinical records.
 * Never grants access purely from platform_admin, super_admin, family membership,
 * or same-hospital membership.
 */
export function assertClinicalRecordAccess(params: {
  actor: AuthenticatedActor;
  patientUserId: string;
  hasActiveConsent: boolean;
  hasActiveCaregiverRelation: boolean;
  hasDirectionalSharePermission?: boolean;
  hasActiveCareRelationship?: boolean;
  authorisedAdminClinicalAuditPurpose?: string | null;
}): { allowed: boolean; context: string } {
  const {
    actor,
    patientUserId,
    hasActiveConsent,
    hasActiveCaregiverRelation,
    hasDirectionalSharePermission = false,
    hasActiveCareRelationship = false,
    authorisedAdminClinicalAuditPurpose = null,
  } = params;

  if (actor.accountStatus === "suspended") {
    return { allowed: false, context: "denied_account_suspended" };
  }

  if (actor.userId === patientUserId) {
    return { allowed: true, context: "patient_self" };
  }

  if (hasActiveCaregiverRelation) {
    return { allowed: true, context: "verified_caregiver" };
  }

  if (hasDirectionalSharePermission) {
    return { allowed: true, context: "directional_family_share" };
  }

  if (hasActiveConsent) {
    return { allowed: true, context: "explicit_patient_consent" };
  }

  if (
    hasActiveCareRelationship &&
    actor.roles.includes("healthcare_professional")
  ) {
    return { allowed: true, context: "authorised_care_relationship" };
  }

  if (
    authorisedAdminClinicalAuditPurpose &&
    authorisedAdminClinicalAuditPurpose.trim().length >= 12 &&
    hasAdminPermission(actor, "security_administration")
  ) {
    return { allowed: true, context: "audited_admin_clinical_purpose" };
  }

  return { allowed: false, context: "denied_missing_consent" };
}
