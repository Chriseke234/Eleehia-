import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCadreConfig } from "@/modules/professionals/cadres";
import { isValidUuid } from "@/lib/utilities/format";
import type { AuthenticatedActor } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";

export const createPrescriptionSchema = z.object({
  patientId: z.string().min(1),
  patientName: z.string().min(2),
  medicationName: z.string().trim().min(2, "Medication name is required").max(120),
  dosage: z.string().trim().min(1, "Dosage is required").max(60),
  frequency: z.string().trim().min(2, "Frequency is required").max(80),
  durationDays: z.coerce.number().int().min(1).max(365),
  instructions: z.string().trim().min(3).max(400),
  hasVerifiedConsent: z.boolean().default(true),
});

export const createConsultationSchema = z.object({
  patientId: z.string().min(1),
  patientName: z.string().min(2),
  chiefComplaint: z.string().trim().min(4).max(300),
  assessment: z.string().trim().min(4).max(1000),
  plan: z.string().trim().min(4).max(1000),
  vitals: z.string().trim().max(200).optional(),
});

export interface AuthorisedPatientSummary {
  patientId: string;
  fullName: string;
  eleehiaHealthId: string;
  consentScope: string;
  allergies: string[];
  nextVisit: string;
  reason: string;
  hasActiveConsent: boolean;
}

export interface IssuedPrescription {
  id: string;
  patientId: string;
  patientName: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  instructions: string;
  authorName: string;
  status: "active" | "dispensed" | "cancelled";
  issuedAt: string;
}

export interface ClinicalConsultationNote {
  id: string;
  patientId: string;
  patientName: string;
  chiefComplaint: string;
  assessment: string;
  plan: string;
  vitals?: string;
  authorName: string;
  status: "finalised";
  createdAt: string;
}

export async function getProfessionalSnapshot(actor: AuthenticatedActor) {
  const supabase = await createSupabaseServerClient();
  const baseProfile = {
    fullName: actor.fullName,
    specialty: "Registered Clinician",
    licenseNumber: "Verification pending",
    institution: actor.organisations[0]?.organisationName ?? "Independent Practice",
    verificationStatus: "pending" as "pending" | "verified",
    cadre: "medical_doctor",
    cadreLabel: "Medical Doctor (MBBS / MD)",
    regulatoryBody: "MDCN",
    canPrescribe: true,
  };

  if (!supabase) {
    return {
      clinicianProfile: baseProfile,
      authorisedPatients: [] as AuthorisedPatientSummary[],
      recentPrescriptions: [] as IssuedPrescription[],
      recentConsultations: [] as ClinicalConsultationNote[],
    };
  }

  let profData: Record<string, unknown> | null = null;
  const profAttempt = await supabase
    .from("healthcare_professionals")
    .select(
      "title, specialty, license_number, verification_status, profession_cadre, regulatory_body, can_prescribe"
    )
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (profAttempt.error && profAttempt.error.code === "42703") {
    const legacy = await supabase
      .from("healthcare_professionals")
      .select("title, specialty, license_number, verification_status")
      .eq("user_id", actor.userId)
      .maybeSingle();
    profData = (legacy.data as Record<string, unknown> | null) ?? null;
  } else {
    profData = (profAttempt.data as Record<string, unknown> | null) ?? null;
  }

  const { data: consentRows } = await supabase
    .from("patient_consents")
    .select("patient_id, scope, purpose, patients(full_name, eleehia_health_id)")
    .eq("grantee_user_id", actor.userId)
    .is("revoked_at", null);

  const prof = profData;
  const cadreConfig = getCadreConfig(
    typeof prof?.profession_cadre === "string" ? prof.profession_cadre : null
  );
  const canPrescribe =
    typeof prof?.can_prescribe === "boolean"
      ? prof.can_prescribe
      : cadreConfig.canPrescribe;

  const authorisedPatients: AuthorisedPatientSummary[] = (consentRows ?? []).map((row) => {
    const pRel = row.patients as
      | { full_name?: string; eleehia_health_id?: string }
      | Array<{ full_name?: string; eleehia_health_id?: string }>
      | null;
    const pat = Array.isArray(pRel) ? pRel[0] : pRel;
    return {
      patientId: row.patient_id as string,
      fullName: pat?.full_name || "Consented Patient",
      eleehiaHealthId: pat?.eleehia_health_id || "—",
      consentScope: String(row.scope).replace(/_/g, " "),
      allergies: [],
      nextVisit: "Scheduled via Eleehia",
      reason: (row.purpose as string) || "General care",
      hasActiveConsent: true,
    };
  });

  return {
    clinicianProfile: {
      fullName: prof?.title ? `${String(prof.title)} ${actor.fullName}` : actor.fullName,
      specialty: (prof?.specialty as string) || baseProfile.specialty,
      licenseNumber: (prof?.license_number as string) || baseProfile.licenseNumber,
      institution: baseProfile.institution,
      verificationStatus:
        prof?.verification_status === "verified" ? ("verified" as const) : ("pending" as const),
      cadre: cadreConfig.id,
      cadreLabel: cadreConfig.label,
      regulatoryBody:
        (typeof prof?.regulatory_body === "string" && prof.regulatory_body) ||
        cadreConfig.regulatoryBody,
      canPrescribe,
    },
    authorisedPatients,
    recentPrescriptions: [] as IssuedPrescription[],
    recentConsultations: [] as ClinicalConsultationNote[],
  };
}

export async function issueAuditedPrescription(params: {
  actor: AuthenticatedActor;
  input: z.infer<typeof createPrescriptionSchema>;
}): Promise<{ ok: true; prescription: IssuedPrescription } | { ok: false; error: string; status: number }> {
  const { actor, input } = params;

  if (!canAccessWorkspace(actor.roles, "professional")) {
    return {
      ok: false,
      error: "Forbidden: Only verified healthcare professionals can issue prescriptions.",
      status: 403,
    };
  }

  if (!input.hasVerifiedConsent) {
    return {
      ok: false,
      error: "Consent required: No active patient authorisation found for this patient.",
      status: 403,
    };
  }

  // Server-side scope-of-practice guardrail: non-prescribing cadres cannot issue Rx
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data: profRow } = await supabase
      .from("healthcare_professionals")
      .select("can_prescribe")
      .eq("user_id", actor.userId)
      .maybeSingle();

    if (profRow && profRow.can_prescribe === false) {
      return {
        ok: false,
        error:
          "Scope of practice restriction: Your verified healthcare cadre does not include independent prescribing privileges.",
        status: 403,
      };
    }
  }

  const createdAt = new Date().toISOString();
  let persistedId = `rx-${Date.now()}`;

  // Sync issued e-prescription into both `prescriptions` (for pharmacies) & `medications` (for patient portal)
  if (supabase && isValidUuid(input.patientId)) {
    const { data: insertedRx } = await supabase
      .from("prescriptions")
      .insert({
        patient_id: input.patientId,
        prescriber_user_id: actor.userId,
        medication_name: input.medicationName,
        dosage: input.dosage,
        frequency: input.frequency,
        duration_days: input.durationDays,
        instructions: input.instructions,
        status: "active",
      })
      .select("id")
      .maybeSingle();

    if (insertedRx?.id) {
      persistedId = String(insertedRx.id);
    }

    await supabase.from("medications").insert({
      patient_id: input.patientId,
      name: input.medicationName,
      dosage: input.dosage,
      frequency: input.frequency,
      route: "Oral",
      instructions: input.instructions,
      provenance: "clinician_authored",
      is_active: true,
    });
  }

  const prescription: IssuedPrescription = {
    id: persistedId,
    patientId: input.patientId,
    patientName: input.patientName,
    medicationName: input.medicationName,
    dosage: input.dosage,
    frequency: input.frequency,
    durationDays: input.durationDays,
    instructions: input.instructions,
    authorName: actor.fullName,
    status: "active",
    issuedAt: createdAt,
  };

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "healthcare_professional",
    patientId: input.patientId,
    action: "prescription.create",
    resourceType: "prescriptions",
    accessContext: "explicit_patient_consent",
    metadata: {
      medicationName: input.medicationName,
      durationDays: input.durationDays,
    },
  });

  return { ok: true, prescription };
}
