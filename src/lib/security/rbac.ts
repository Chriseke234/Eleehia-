import type { AppRole, AuthenticatedActor, WorkspaceId } from "@/types/domain";

/**
 * Server-side Role-Based Access Control (RBAC) & Workspace Authorisation.
 * Architecture Spec Sections 5 & 6:
 * - A user may legitimately hold multiple roles (e.g., doctor + patient).
 * - Platform administrators do NOT automatically gain clinical record access.
 */

const WORKSPACE_ROLE_MAP: Record<WorkspaceId, AppRole[]> = {
  patient: ["patient", "caregiver"],
  professional: ["healthcare_professional"],
  hospital: ["hospital_admin", "hospital_staff"],
  laboratory: ["laboratory_admin", "laboratory_staff"],
  pharmacy: ["pharmacy_admin", "pharmacy_staff"],
  admin: ["platform_admin", "verification_officer"],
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
 * Enforces explicit permission check for accessing a patient's clinical records.
 * Never grants access purely from platform_admin or same-hospital membership.
 */
export function assertClinicalRecordAccess(params: {
  actor: AuthenticatedActor;
  patientUserId: string;
  hasActiveConsent: boolean;
  hasActiveCaregiverRelation: boolean;
}): { allowed: boolean; context: string } {
  const { actor, patientUserId, hasActiveConsent, hasActiveCaregiverRelation } =
    params;

  if (actor.userId === patientUserId) {
    return { allowed: true, context: "patient_self" };
  }

  if (hasActiveCaregiverRelation) {
    return { allowed: true, context: "verified_caregiver" };
  }

  if (hasActiveConsent) {
    return { allowed: true, context: "explicit_patient_consent" };
  }

  return { allowed: false, context: "denied_missing_consent" };
}
