import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";

/**
 * Revision 1.1 Section 5: Doctor Registration, Independent Practice &
 * Multi-Hospital Affiliation Domain Module.
 *
 * Guarantees:
 * - Independent doctors operate without needing any hospital membership.
 * - Doctors may hold multiple simultaneous hospital affiliations.
 * - Affiliations require explicit mutual approval (doctor acceptance + hospital approval)
 *   before transitioning to `active`.
 * - Hospital A never gains access to Hospital B's affiliation or the doctor's independent practice.
 */

export type AffiliationStatus =
  | "pending"
  | "active"
  | "rejected"
  | "suspended"
  | "terminated";

export interface AffiliationRecord {
  id: string;
  professionalId: string;
  organisationId: string;
  organisationName?: string;
  initiatedBy: "hospital" | "doctor";
  departmentName: string | null;
  roleTitle: string;
  status: AffiliationStatus;
  doctorAcceptedAt: string | null;
  hospitalApprovedAt: string | null;
  createdAt: string;
}

export interface IndependentPracticeInput {
  practiceName: string;
  practiceType: "independent" | "telehealth_only" | "clinic_private";
  address?: string;
  city?: string;
  state?: string;
  consultationFeeNgn: number;
  acceptsTelehealth: boolean;
  acceptsInPerson: boolean;
}

const VALID_TRANSITIONS: Record<AffiliationStatus, AffiliationStatus[]> = {
  pending: ["active", "rejected"],
  active: ["suspended", "terminated"],
  suspended: ["active", "terminated"],
  rejected: [],
  terminated: [],
};

/**
 * Pure state-transition validator enforcing mutual approval before activation.
 */
export function evaluateAffiliationTransition(params: {
  currentStatus: AffiliationStatus;
  targetStatus: AffiliationStatus;
  doctorAccepted: boolean;
  hospitalApproved: boolean;
}): { valid: boolean; reason?: string } {
  const { currentStatus, targetStatus, doctorAccepted, hospitalApproved } = params;

  if (!VALID_TRANSITIONS[currentStatus].includes(targetStatus)) {
    return {
      valid: false,
      reason: `Cannot transition affiliation from ${currentStatus} to ${targetStatus}.`,
    };
  }

  if (targetStatus === "active" && (!doctorAccepted || !hospitalApproved)) {
    return {
      valid: false,
      reason:
        "Both doctor acceptance and hospital approval are required before an affiliation becomes active.",
    };
  }

  return { valid: true };
}

/**
 * Checks whether a hospital can inspect a doctor's affiliation or practice.
 * Hospital A can only view its own affiliation record — never another hospital's
 * affiliation or the doctor's independent practice.
 */
export function canHospitalAccessAffiliation(
  actingHospitalOrgIds: string[],
  affiliationOrgId: string | null
): boolean {
  if (!affiliationOrgId) return false; // Independent practice is strictly private to the doctor
  return actingHospitalOrgIds.includes(affiliationOrgId);
}

/**
 * Lists all hospital affiliations for the signed-in doctor.
 */
export async function listDoctorAffiliations(
  actor: AuthenticatedActor
): Promise<AffiliationRecord[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: prof } = await supabase
    .from("healthcare_professionals")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!prof) return [];

  const { data } = await supabase
    .from("professional_affiliation_requests")
    .select(
      "id, professional_id, organisation_id, initiated_by, department_name, role_title, status, doctor_accepted_at, hospital_approved_at, created_at, organisations(name)"
    )
    .eq("professional_id", prof.id)
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => {
    const orgRel = row.organisations as
      | { name?: string }
      | Array<{ name?: string }>
      | null;
    const orgName = Array.isArray(orgRel)
      ? orgRel[0]?.name
      : orgRel?.name;
    return {
      id: row.id as string,
      professionalId: row.professional_id as string,
      organisationId: row.organisation_id as string,
      organisationName: orgName ?? "Hospital",
      initiatedBy: row.initiated_by as "hospital" | "doctor",
      departmentName: (row.department_name as string | null) ?? null,
      roleTitle: (row.role_title as string) ?? "Attending Physician",
      status: row.status as AffiliationStatus,
      doctorAcceptedAt: (row.doctor_accepted_at as string | null) ?? null,
      hospitalApprovedAt: (row.hospital_approved_at as string | null) ?? null,
      createdAt: row.created_at as string,
    };
  });
}

/**
 * Creates or updates an independent practice for a verified doctor without
 * requiring any hospital membership.
 */
export async function upsertIndependentPractice(
  actor: AuthenticatedActor,
  input: IndependentPracticeInput
): Promise<{ ok: boolean; practiceId?: string; error?: string }> {
  if (!actor.roles.includes("healthcare_professional")) {
    return { ok: false, error: "Only healthcare professionals can manage an independent practice." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Database connection unavailable." };

  const { data: prof } = await supabase
    .from("healthcare_professionals")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!prof) {
    return { ok: false, error: "Professional profile not found." };
  }

  const { data, error } = await supabase
    .from("professional_practices")
    .insert({
      professional_id: prof.id,
      practice_name: input.practiceName.trim(),
      practice_type: input.practiceType,
      address: input.address?.trim() ?? null,
      city: input.city?.trim() ?? null,
      state: input.state?.trim() ?? null,
      consultation_fee_ngn: Math.max(0, input.consultationFeeNgn),
      accepts_telehealth: input.acceptsTelehealth,
      accepts_in_person: input.acceptsInPerson,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Unable to save practice." };
  }

  return { ok: true, practiceId: data.id as string };
}

/**
 * Responds to a pending doctor-hospital affiliation request.
 * Only transitions to `active` once both doctor acceptance and hospital approval exist.
 */
export async function respondToAffiliationRequest(params: {
  actor: AuthenticatedActor;
  affiliationId: string;
  decision: "accept" | "reject" | "suspend" | "terminate";
}): Promise<{ ok: boolean; status?: AffiliationStatus; error?: string }> {
  const { actor, affiliationId, decision } = params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Database connection unavailable." };

  const { data: existing } = await supabase
    .from("professional_affiliation_requests")
    .select(
      "id, professional_id, organisation_id, status, doctor_accepted_at, hospital_approved_at"
    )
    .eq("id", affiliationId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Affiliation request not found." };
  }

  const { data: prof } = await supabase
    .from("healthcare_professionals")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  const isDoctorOwner = prof?.id === existing.professional_id;
  const isHospitalAdmin = actor.organisations.some(
    (o) =>
      o.organisationId === existing.organisation_id &&
      (o.role === "hospital_owner" || o.role === "hospital_admin")
  );

  if (!isDoctorOwner && !isHospitalAdmin) {
    return {
      ok: false,
      error: "You are not authorised to respond to this affiliation.",
    };
  }

  const now = new Date().toISOString();
  const nextDoctorAccepted =
    existing.doctor_accepted_at ??
    (isDoctorOwner && decision === "accept" ? now : null);
  const nextHospitalApproved =
    existing.hospital_approved_at ??
    (isHospitalAdmin && decision === "accept" ? now : null);

  let targetStatus: AffiliationStatus = existing.status as AffiliationStatus;
  if (decision === "accept") {
    targetStatus =
      nextDoctorAccepted && nextHospitalApproved ? "active" : "pending";
  } else if (decision === "reject") {
    targetStatus = "rejected";
  } else if (decision === "suspend") {
    targetStatus = "suspended";
  } else if (decision === "terminate") {
    targetStatus = "terminated";
  }

  if (targetStatus !== existing.status) {
    const check = evaluateAffiliationTransition({
      currentStatus: existing.status as AffiliationStatus,
      targetStatus,
      doctorAccepted: Boolean(nextDoctorAccepted),
      hospitalApproved: Boolean(nextHospitalApproved),
    });
    if (!check.valid) {
      return { ok: false, error: check.reason };
    }
  }

  const { error } = await supabase
    .from("professional_affiliation_requests")
    .update({
      status: targetStatus,
      doctor_accepted_at: nextDoctorAccepted,
      hospital_approved_at: nextHospitalApproved,
      updated_at: now,
    })
    .eq("id", affiliationId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, status: targetStatus };
}
