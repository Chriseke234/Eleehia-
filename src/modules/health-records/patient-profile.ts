import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";
import type { AuthenticatedActor } from "@/types/domain";

import {
  BLOOD_GROUP_VALUES,
  GENOTYPE_VALUES,
} from "@/modules/health-records/constants";

export { BLOOD_GROUP_VALUES, GENOTYPE_VALUES };

export const PREGNANCY_STATUS_VALUES = [
  "not_specified",
  "pregnant",
  "not_pregnant",
  "trying_to_conceive",
  "postpartum",
  "not_applicable",
] as const;

export const BREASTFEEDING_STATUS_VALUES = [
  "not_specified",
  "yes",
  "no",
  "not_applicable",
] as const;

export const BUDGET_PREFERENCE_VALUES = [
  "any",
  "budget_friendly",
  "mid_range",
  "premium",
] as const;

export type PregnancyStatus = (typeof PREGNANCY_STATUS_VALUES)[number];
export type BreastfeedingStatus = (typeof BREASTFEEDING_STATUS_VALUES)[number];
export type BudgetPreference = (typeof BUDGET_PREFERENCE_VALUES)[number];

export interface ProgressivePatientProfile {
  patientId: string | null;
  // Basic info
  dateOfBirth: string | null;
  ageYears: number | null;
  sexAtBirth: string | null;
  genderIdentity: string | null;
  relevantAnatomyNotes: string | null;
  bloodGroup: string | null;
  genotype: string | null;
  // Health info
  heightCm: number | null;
  weightKg: number | null;
  chronicConditions: string[];
  allergies: string[];
  currentMedications: string[];
  previousSurgeries: string[];
  familyMedicalHistory: string[];
  // Additional clinical context (never assumed solely from sexAtBirth)
  pregnancyStatus: PregnancyStatus;
  breastfeedingStatus: BreastfeedingStatus;
  // Care & location preferences
  preferredCity: string | null;
  preferredState: string | null;
  budgetPreference: BudgetPreference;
  aiPersonalisationEnabled: boolean;
}

const cleanStringArraySchema = z
  .array(z.string().trim().min(1).max(120))
  .max(25)
  .transform((arr) => Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean))));

export const updatePatientProfileSchema = z.object({
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .nullable()
    .optional(),
  sexAtBirth: z
    .enum(["female", "male", "intersex", "prefer_not_to_say"])
    .nullable()
    .optional(),
  genderIdentity: z.string().trim().max(80).nullable().optional(),
  relevantAnatomyNotes: z.string().trim().max(240).nullable().optional(),
  bloodGroup: z.enum(BLOOD_GROUP_VALUES).nullable().optional(),
  genotype: z.enum(GENOTYPE_VALUES).nullable().optional(),
  heightCm: z.number().min(30).max(280).nullable().optional(),
  weightKg: z.number().min(1).max(450).nullable().optional(),
  chronicConditions: cleanStringArraySchema.optional(),
  previousSurgeries: cleanStringArraySchema.optional(),
  familyMedicalHistory: cleanStringArraySchema.optional(),
  addAllergy: z
    .object({
      substance: z.string().trim().min(2).max(100),
      reaction: z.string().trim().max(160).optional(),
    })
    .optional(),
  pregnancyStatus: z.enum(PREGNANCY_STATUS_VALUES).optional(),
  breastfeedingStatus: z.enum(BREASTFEEDING_STATUS_VALUES).optional(),
  preferredCity: z.string().trim().max(80).nullable().optional(),
  preferredState: z.string().trim().max(80).nullable().optional(),
  budgetPreference: z.enum(BUDGET_PREFERENCE_VALUES).optional(),
  aiPersonalisationEnabled: z.boolean().optional(),
});

export type UpdatePatientProfileInput = z.infer<
  typeof updatePatientProfileSchema
>;

export function computeAgeYears(dateOfBirth: string | null | undefined): number | null {
  if (!dateOfBirth) return null;
  const parsed = new Date(dateOfBirth);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}

export function createEmptyProgressiveProfile(): ProgressivePatientProfile {
  return {
    patientId: null,
    dateOfBirth: null,
    ageYears: null,
    sexAtBirth: null,
    genderIdentity: null,
    relevantAnatomyNotes: null,
    bloodGroup: null,
    genotype: null,
    heightCm: null,
    weightKg: null,
    chronicConditions: [],
    allergies: [],
    currentMedications: [],
    previousSurgeries: [],
    familyMedicalHistory: [],
    pregnancyStatus: "not_specified",
    breastfeedingStatus: "not_specified",
    preferredCity: null,
    preferredState: null,
    budgetPreference: "any",
    aiPersonalisationEnabled: true,
  };
}

/**
 * Loads the authenticated patient's progressive clinical profile from Supabase.
 * Gracefully degrades if `patient_health_profiles` migration has not yet been run.
 */
export async function getProgressivePatientProfile(
  actor: AuthenticatedActor
): Promise<ProgressivePatientProfile> {
  const empty = createEmptyProgressiveProfile();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return empty;

  const { data: patientRow } = await supabase
    .from("patients")
    .select(
      "id, date_of_birth, sex_at_birth, blood_group, genotype, city, state_of_residence"
    )
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!patientRow?.id) return empty;
  const patientId = String(patientRow.id);

  const [allergyRes, medRes, maternalRes, healthRecRes, extRes] =
    await Promise.all([
      supabase
        .from("allergies")
        .select("substance, reaction")
        .eq("patient_id", patientId)
        .eq("is_active", true)
        .limit(20),
      supabase
        .from("medications")
        .select("name, dosage, frequency")
        .eq("patient_id", patientId)
        .eq("is_active", true)
        .limit(20),
      supabase
        .from("maternal_profiles")
        .select("is_active, gestational_weeks")
        .eq("patient_id", patientId)
        .eq("is_active", true)
        .maybeSingle(),
      supabase
        .from("health_records")
        .select("category, title")
        .eq("patient_id", patientId)
        .in("category", ["allergy", "diagnosis"])
        .limit(20),
      supabase
        .from("patient_health_profiles")
        .select("*")
        .eq("user_id", actor.userId)
        .maybeSingle(),
    ]);

  const ext = extRes.error ? null : extRes.data;

  const allergiesFromTable = (allergyRes.data ?? []).map((a) =>
    a.reaction ? `${a.substance} (${a.reaction})` : String(a.substance)
  );
  const allergiesFromRecords = (healthRecRes.data ?? [])
    .filter((r) => r.category === "allergy")
    .map((r) => String(r.title));

  const diagnosesFromRecords = (healthRecRes.data ?? [])
    .filter((r) => r.category === "diagnosis")
    .map((r) => String(r.title));

  const chronicConditions = Array.from(
    new Set([
      ...((ext?.chronic_conditions as string[] | undefined) ?? []),
      ...diagnosesFromRecords,
    ])
  );

  const currentMedications = (medRes.data ?? []).map((m) =>
    [m.name, m.dosage, m.frequency].filter(Boolean).join(" ")
  );

  const dob = (patientRow.date_of_birth as string | null) ?? null;

  let pregnancyStatus: PregnancyStatus =
    (ext?.pregnancy_status as PregnancyStatus | undefined) ?? "not_specified";
  if (pregnancyStatus === "not_specified" && maternalRes.data?.is_active) {
    pregnancyStatus = "pregnant";
  }

  return {
    patientId,
    dateOfBirth: dob,
    ageYears: computeAgeYears(dob),
    sexAtBirth: (patientRow.sex_at_birth as string | null) ?? null,
    genderIdentity: (ext?.gender_identity as string | null) ?? null,
    relevantAnatomyNotes: (ext?.relevant_anatomy_notes as string | null) ?? null,
    bloodGroup: (patientRow.blood_group as string | null) ?? null,
    genotype: (patientRow.genotype as string | null) ?? null,
    heightCm:
      ext?.height_cm !== null && ext?.height_cm !== undefined
        ? Number(ext.height_cm)
        : null,
    weightKg:
      ext?.weight_kg !== null && ext?.weight_kg !== undefined
        ? Number(ext.weight_kg)
        : null,
    chronicConditions,
    allergies: Array.from(new Set([...allergiesFromTable, ...allergiesFromRecords])),
    currentMedications,
    previousSurgeries: (ext?.previous_surgeries as string[] | undefined) ?? [],
    familyMedicalHistory:
      (ext?.family_medical_history as string[] | undefined) ?? [],
    pregnancyStatus,
    breastfeedingStatus:
      (ext?.breastfeeding_status as BreastfeedingStatus | undefined) ??
      "not_specified",
    preferredCity:
      (ext?.preferred_city as string | null) ??
      (patientRow.city as string | null) ??
      null,
    preferredState:
      (ext?.preferred_state as string | null) ??
      (patientRow.state_of_residence as string | null) ??
      null,
    budgetPreference:
      (ext?.budget_preference as BudgetPreference | undefined) ?? "any",
    aiPersonalisationEnabled:
      ext?.ai_personalisation_enabled !== undefined
        ? Boolean(ext.ai_personalisation_enabled)
        : true,
  };
}

/**
 * Updates the authenticated patient's progressive health profile across
 * `public.patients`, `public.patient_health_profiles`, and optionally `public.allergies`.
 */
export async function updateProgressivePatientProfile(
  actor: AuthenticatedActor,
  input: UpdatePatientProfileInput
): Promise<
  | { ok: true; profile: ProgressivePatientProfile }
  | { ok: false; error: string }
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database service is not configured." };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!patientRow?.id) {
    return { ok: false, error: "Patient profile not found." };
  }
  const patientId = String(patientRow.id);

  // 1. Update core columns on `public.patients` when supplied
  const patientUpdates: Record<string, unknown> = {};
  if (input.dateOfBirth !== undefined) patientUpdates.date_of_birth = input.dateOfBirth;
  if (input.sexAtBirth !== undefined) patientUpdates.sex_at_birth = input.sexAtBirth;
  if (input.bloodGroup !== undefined) patientUpdates.blood_group = input.bloodGroup;
  if (input.genotype !== undefined) patientUpdates.genotype = input.genotype;
  if (input.preferredCity !== undefined) patientUpdates.city = input.preferredCity;
  if (input.preferredState !== undefined) {
    patientUpdates.state_of_residence = input.preferredState;
  }

  if (Object.keys(patientUpdates).length > 0) {
    patientUpdates.updated_at = new Date().toISOString();
    const { error: patErr } = await supabase
      .from("patients")
      .update(patientUpdates)
      .eq("id", patientId)
      .eq("user_id", actor.userId);
    if (patErr) {
      return { ok: false, error: "Unable to save basic profile details." };
    }
  }

  // 2. Optionally record a confirmed allergy
  if (input.addAllergy) {
    await supabase.from("allergies").insert({
      patient_id: patientId,
      substance: input.addAllergy.substance,
      reaction: input.addAllergy.reaction || "Reported by patient",
      severity: "moderate",
      provenance: "patient_submitted",
      author_user_id: actor.userId,
    });
  }

  // 3. Upsert extended progressive fields in `public.patient_health_profiles`
  const extUpdates: Record<string, unknown> = {
    patient_id: patientId,
    user_id: actor.userId,
    updated_at: new Date().toISOString(),
  };

  if (input.genderIdentity !== undefined) extUpdates.gender_identity = input.genderIdentity;
  if (input.relevantAnatomyNotes !== undefined) {
    extUpdates.relevant_anatomy_notes = input.relevantAnatomyNotes;
  }
  if (input.heightCm !== undefined) extUpdates.height_cm = input.heightCm;
  if (input.weightKg !== undefined) extUpdates.weight_kg = input.weightKg;
  if (input.chronicConditions !== undefined) {
    extUpdates.chronic_conditions = input.chronicConditions;
  }
  if (input.previousSurgeries !== undefined) {
    extUpdates.previous_surgeries = input.previousSurgeries;
  }
  if (input.familyMedicalHistory !== undefined) {
    extUpdates.family_medical_history = input.familyMedicalHistory;
  }
  if (input.pregnancyStatus !== undefined) {
    extUpdates.pregnancy_status = input.pregnancyStatus;
  }
  if (input.breastfeedingStatus !== undefined) {
    extUpdates.breastfeeding_status = input.breastfeedingStatus;
  }
  if (input.preferredCity !== undefined) extUpdates.preferred_city = input.preferredCity;
  if (input.preferredState !== undefined) {
    extUpdates.preferred_state = input.preferredState;
  }
  if (input.budgetPreference !== undefined) {
    extUpdates.budget_preference = input.budgetPreference;
  }
  if (input.aiPersonalisationEnabled !== undefined) {
    extUpdates.ai_personalisation_enabled = input.aiPersonalisationEnabled;
  }

  const { error: extErr } = await supabase
    .from("patient_health_profiles")
    .upsert(extUpdates, { onConflict: "user_id" });

  if (extErr) {
    return {
      ok: false,
      error:
        "Unable to save extended health profile fields. Ensure migration 0018 has been applied.",
    };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "patient",
    patientId,
    action: "patient_profile.updated",
    resourceType: "patient_health_profiles",
    accessContext: "patient_self",
  });

  const updated = await getProgressivePatientProfile(actor);
  return { ok: true, profile: updated };
}
