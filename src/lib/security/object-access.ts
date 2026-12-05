import type { AuthenticatedActor } from "@/types/domain";
import { assertClinicalRecordAccess, hasAdminPermission } from "@/lib/security/rbac";
import { canAccessOrganisationOperationalData } from "@/modules/clinical/provenance";
import {
  evaluateDirectionalShareAccess,
  type DirectionalSharePermission,
  type ShareableRecordCategory,
} from "@/modules/family/sharing";

/**
 * Security Spec Sections 4, 5, 6 & 14:
 * Object-Level Access Control (IDOR Protection).
 *
 * Guarantees:
 * - Never relies on UUID unguessability as a security boundary.
 * - Verifies explicit ownership, active consent, directional family permission,
 *   or active organisation membership for every resource access.
 * - Returns a uniform opaque denial message so callers cannot enumerate
 *   whether another user's resource ID exists.
 */

export const OPAQUE_ACCESS_DENIED =
  "You do not have permission to access this resource.";

export interface ObjectAccessVerdict {
  allowed: boolean;
  context: string;
  httpStatus: 200 | 403;
  publicError?: string;
}

/**
 * Verifies object-level access to a patient-owned clinical resource
 * (record, document, lab result, prescription, consultation, appointment).
 */
export function authorizePatientObjectAccess(params: {
  actor: AuthenticatedActor;
  resourceOwnerUserId: string;
  category: ShareableRecordCategory;
  operation: "read" | "write" | "delete";
  hasActiveConsent?: boolean;
  hasActiveCaregiverRelation?: boolean;
  hasActiveCareRelationship?: boolean;
  directionalPermissions?: DirectionalSharePermission[];
  authorisedAdminClinicalAuditPurpose?: string | null;
}): ObjectAccessVerdict {
  const {
    actor,
    resourceOwnerUserId,
    category,
    operation,
    hasActiveConsent = false,
    hasActiveCaregiverRelation = false,
    hasActiveCareRelationship = false,
    directionalPermissions = [],
    authorisedAdminClinicalAuditPurpose = null,
  } = params;

  // Writes and deletes on patient-owned records are restricted to the patient owner
  // (or an authorised clinician authoring within an active care relationship for write).
  if (operation === "delete") {
    if (actor.userId === resourceOwnerUserId && actor.accountStatus !== "suspended") {
      return { allowed: true, context: "patient_self_delete", httpStatus: 200 };
    }
    return {
      allowed: false,
      context: "denied_delete_not_owner",
      httpStatus: 403,
      publicError: OPAQUE_ACCESS_DENIED,
    };
  }

  if (operation === "write") {
    if (actor.userId === resourceOwnerUserId && actor.accountStatus !== "suspended") {
      return { allowed: true, context: "patient_self_write", httpStatus: 200 };
    }
    if (
      actor.roles.includes("healthcare_professional") &&
      (hasActiveCareRelationship || hasActiveConsent) &&
      actor.accountStatus !== "suspended"
    ) {
      return {
        allowed: true,
        context: "clinician_authorised_write",
        httpStatus: 200,
      };
    }
    return {
      allowed: false,
      context: "denied_write_unauthorized",
      httpStatus: 403,
      publicError: OPAQUE_ACCESS_DENIED,
    };
  }

  // Read access: check directional family share first, then clinical record access rules
  const directional = evaluateDirectionalShareAccess({
    ownerUserId: resourceOwnerUserId,
    accessorUserId: actor.userId,
    requestedCategory: category,
    permissions: directionalPermissions,
  });

  const clinical = assertClinicalRecordAccess({
    actor,
    patientUserId: resourceOwnerUserId,
    hasActiveConsent,
    hasActiveCaregiverRelation,
    hasDirectionalSharePermission: directional.allowed && actor.userId !== resourceOwnerUserId,
    hasActiveCareRelationship,
    authorisedAdminClinicalAuditPurpose,
  });

  if (clinical.allowed) {
    return { allowed: true, context: clinical.context, httpStatus: 200 };
  }

  return {
    allowed: false,
    context: clinical.context,
    httpStatus: 403,
    publicError: OPAQUE_ACCESS_DENIED,
  };
}

/**
 * Verifies object-level access to a financial transaction record.
 * Only the payer, the receiving doctor, an active member of the receiving
 * hospital/organisation, or a `financial_operations` administrator may view it.
 */
export function authorizeTransactionObjectAccess(params: {
  actor: AuthenticatedActor;
  payerUserId: string | null;
  recipientProfessionalUserId: string | null;
  recipientOrganisationId: string | null;
}): ObjectAccessVerdict {
  const {
    actor,
    payerUserId,
    recipientProfessionalUserId,
    recipientOrganisationId,
  } = params;

  if (actor.accountStatus === "suspended") {
    return {
      allowed: false,
      context: "denied_account_suspended",
      httpStatus: 403,
      publicError: OPAQUE_ACCESS_DENIED,
    };
  }

  if (payerUserId && actor.userId === payerUserId) {
    return { allowed: true, context: "transaction_payer", httpStatus: 200 };
  }

  if (recipientProfessionalUserId && actor.userId === recipientProfessionalUserId) {
    return { allowed: true, context: "transaction_doctor", httpStatus: 200 };
  }

  if (
    recipientOrganisationId &&
    canAccessOrganisationOperationalData(actor, recipientOrganisationId)
  ) {
    return { allowed: true, context: "transaction_organisation", httpStatus: 200 };
  }

  if (hasAdminPermission(actor, "financial_operations")) {
    return { allowed: true, context: "transaction_financial_admin", httpStatus: 200 };
  }

  return {
    allowed: false,
    context: "denied_transaction_not_participant",
    httpStatus: 403,
    publicError: OPAQUE_ACCESS_DENIED,
  };
}
