import type {
  AuthenticatedActor,
  RecordProvenance,
  VerificationStatus,
} from "@/types/domain";

/**
 * Revision 1.1 Section 4.4, 4.5, 9.5 & AC #8, #9, #10, #20:
 * Institutional Isolation, Clinical Provenance & Amendment History.
 */

export interface ClinicalRecordAttribution {
  sourceOrganisationId: string | null;
  authorProfessionalId: string;
  patientId: string;
  consultationId?: string | null;
  provenance: RecordProvenance;
  verificationStatus: VerificationStatus;
  createdAt: string;
  amendedAt: string | null;
  amendmentReason: string | null;
  accessContext: string;
}

/**
 * Verifies strict institutional workspace isolation (AC #8 & #9).
 * A hospital user can ONLY access operational records belonging to an
 * organisation where they hold an active membership.
 */
export function canAccessOrganisationOperationalData(
  actor: AuthenticatedActor,
  targetOrganisationId: string
): boolean {
  if (actor.accountStatus === "suspended") return false;
  return actor.organisations.some(
    (org) => org.organisationId === targetOrganisationId
  );
}

/**
 * Verifies that a doctor has a legitimate care relationship with a specific patient
 * before accessing clinical records (AC #10).
 * Hospital membership alone NEVER grants automatic access to every hospital patient.
 */
export function canDoctorAccessPatientRecord(params: {
  actor: AuthenticatedActor;
  patientId: string;
  assignedCarePatientIds: string[];
  consentedPatientIds: string[];
}): { allowed: boolean; context: string } {
  const { actor, patientId, assignedCarePatientIds, consentedPatientIds } = params;

  if (actor.accountStatus === "suspended") {
    return { allowed: false, context: "denied_account_suspended" };
  }

  if (!actor.roles.includes("healthcare_professional")) {
    return { allowed: false, context: "denied_not_healthcare_professional" };
  }

  if (consentedPatientIds.includes(patientId)) {
    return { allowed: true, context: "explicit_patient_consent" };
  }

  if (assignedCarePatientIds.includes(patientId)) {
    return { allowed: true, context: "active_care_relationship" };
  }

  return { allowed: false, context: "denied_no_care_relationship_or_consent" };
}

/**
 * Produces an immutable amendment stamp preserving original author, source
 * institution, and explicit amendment reason (AC #20).
 */
export function buildClinicalAmendment(params: {
  existing: ClinicalRecordAttribution;
  reason: string;
  amendedAt?: string;
}): { ok: boolean; updated?: ClinicalRecordAttribution; error?: string } {
  const trimmedReason = params.reason.trim();
  if (trimmedReason.length < 5) {
    return {
      ok: false,
      error: "Clinical amendments require an explicit reason (at least 5 characters).",
    };
  }

  return {
    ok: true,
    updated: {
      ...params.existing,
      amendedAt: params.amendedAt ?? new Date().toISOString(),
      amendmentReason: trimmedReason,
    },
  };
}
