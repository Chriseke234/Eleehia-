import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/utilities/format";
import type {
  AuthenticatedActor,
  ConsentScope,
  PatientConsentItem,
} from "@/types/domain";
import type { PatientAccessHistoryItem } from "./constants";

/**
 * Server-side Patient Privacy, Consent Management & Access History Service.
 * All reads and writes are scoped strictly to the authenticated patient's
 * own `patients` row and audited via `public.audit_logs`.
 */

export const createConsentSchema = z.object({
  granteeName: z
    .string()
    .trim()
    .min(2, "Enter the doctor, hospital, or caregiver name.")
    .max(120, "Name must be 120 characters or fewer."),
  granteeType: z.enum([
    "professional",
    "hospital",
    "laboratory",
    "pharmacy",
    "caregiver",
  ]),
  granteeOrganisationId: z.string().uuid().optional().nullable(),
  scope: z.enum([
    "full_phr",
    "consultations_only",
    "medications_only",
    "lab_results_only",
    "maternal_health",
    "emergency_summary",
  ]),
  purpose: z
    .string()
    .trim()
    .min(3, "Briefly describe why you are sharing access.")
    .max(240, "Purpose must be 240 characters or fewer."),
  expiresInDays: z.number().int().min(1).max(3650).optional().nullable(),
});

export const updateConsentSchema = z.object({
  isActive: z.boolean(),
});

function inferGranteeTypeFromOrg(
  orgType: string | null | undefined
): PatientConsentItem["granteeType"] {
  if (orgType === "laboratory") return "laboratory";
  if (orgType === "pharmacy") return "pharmacy";
  return "hospital";
}

function mapConsentRow(row: Record<string, unknown>): PatientConsentItem {
  const orgRel = row.organisations as
    | { name?: string; org_type?: string }
    | Array<{ name?: string; org_type?: string }>
    | null
    | undefined;
  const org = Array.isArray(orgRel) ? orgRel[0] : orgRel;

  const granteeName =
    (typeof row.grantee_name === "string" && row.grantee_name.trim()) ||
    org?.name ||
    (typeof row.purpose === "string" && row.purpose.trim()) ||
    "Authorised Care Provider";

  const rawType = row.grantee_type as PatientConsentItem["granteeType"] | null;
  const granteeType: PatientConsentItem["granteeType"] =
    rawType ??
    (row.grantee_organisation_id
      ? inferGranteeTypeFromOrg(org?.org_type)
      : "professional");

  const expiresAt = (row.expires_at as string | null) ?? null;
  const isExpired =
    expiresAt !== null && Number.isFinite(Date.parse(expiresAt))
      ? Date.parse(expiresAt) < Date.now()
      : false;

  return {
    id: row.id as string,
    granteeName,
    granteeType,
    scope: row.scope as ConsentScope,
    purpose: (row.purpose as string) || "Clinical care access",
    grantedAt: row.granted_at as string,
    expiresAt,
    isActive: !row.revoked_at && !isExpired,
  };
}

async function resolvePatientRowId(actor: AuthenticatedActor): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (existing?.id) return existing.id as string;

  // Provision a minimal patient row if the user has not completed onboarding yet
  const generatedHealthId = `ELH-NG-${Math.floor(100000 + Math.random() * 900000)}`;
  const { data: created } = await supabase
    .from("patients")
    .insert({
      user_id: actor.userId,
      eleehia_health_id: generatedHealthId,
      full_name: actor.fullName,
    })
    .select("id")
    .maybeSingle();

  return (created?.id as string) ?? null;
}

export async function listPatientConsents(
  actor: AuthenticatedActor
): Promise<PatientConsentItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!patientRow?.id) return [];

  const { data: rows, error } = await supabase
    .from("patient_consents")
    .select("*, organisations(name, org_type)")
    .eq("patient_id", patientRow.id)
    .order("granted_at", { ascending: false })
    .limit(50);

  if (error || !rows) {
    // Fallback without join if RLS restricts organisations lookup
    const { data: plainRows } = await supabase
      .from("patient_consents")
      .select("*")
      .eq("patient_id", patientRow.id)
      .order("granted_at", { ascending: false })
      .limit(50);

    return (plainRows ?? []).map((r) => mapConsentRow(r as Record<string, unknown>));
  }

  return rows.map((r) => mapConsentRow(r as Record<string, unknown>));
}

export async function createPatientConsent(
  actor: AuthenticatedActor,
  input: z.infer<typeof createConsentSchema>
): Promise<{ ok: true; consent: PatientConsentItem } | { ok: false; error: string; status: number }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection is not configured.", status: 503 };
  }

  const patientId = await resolvePatientRowId(actor);
  if (!patientId) {
    return { ok: false, error: "Could not locate your patient profile.", status: 404 };
  }

  const expiresAt = input.expiresInDays
    ? new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const insertPayload: Record<string, unknown> = {
    patient_id: patientId,
    grantee_organisation_id: input.granteeOrganisationId ?? null,
    grantee_name: input.granteeName,
    grantee_type: input.granteeType,
    scope: input.scope,
    purpose: input.purpose,
    granted_by: actor.userId,
    expires_at: expiresAt,
  };

  let { data, error } = await supabase
    .from("patient_consents")
    .insert(insertPayload)
    .select("*, organisations(name, org_type)")
    .single();

  // Graceful compatibility if migration 0019 hasn't been applied yet and a verified org was chosen
  if (error && error.code === "42703" && input.granteeOrganisationId) {
    const fallbackPayload = {
      patient_id: patientId,
      grantee_organisation_id: input.granteeOrganisationId,
      scope: input.scope,
      purpose: input.purpose,
      granted_by: actor.userId,
      expires_at: expiresAt,
    };
    const retry = await supabase
      .from("patient_consents")
      .insert(fallbackPayload)
      .select("*, organisations(name, org_type)")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    if (error?.code === "42703" || error?.code === "23514") {
      return {
        ok: false,
        error:
          "Manual grantee sharing requires applying database migration 0019 in Supabase SQL Editor, or selecting a verified facility from the directory.",
        status: 400,
      };
    }
    return {
      ok: false,
      error: "Unable to save sharing permission. Please try again.",
      status: 500,
    };
  }

  const consent = mapConsentRow(data as Record<string, unknown>);

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "patient",
    patientId,
    action: "consent.grant",
    resourceType: "patient_consents",
    resourceId: consent.id,
    accessContext: "patient_self",
    metadata: {
      granteeName: consent.granteeName,
      granteeType: consent.granteeType,
      scope: consent.scope,
    },
  });

  return { ok: true, consent };
}

export async function updatePatientConsentStatus(
  actor: AuthenticatedActor,
  consentId: string,
  isActive: boolean
): Promise<{ ok: true; consent: PatientConsentItem } | { ok: false; error: string; status: number }> {
  if (!isValidUuid(consentId)) {
    return { ok: false, error: "Invalid consent identifier.", status: 400 };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection is not configured.", status: 503 };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!patientRow?.id) {
    return { ok: false, error: "Patient profile not found.", status: 404 };
  }

  const { data, error } = await supabase
    .from("patient_consents")
    .update({
      revoked_at: isActive ? null : new Date().toISOString(),
    })
    .eq("id", consentId)
    .eq("patient_id", patientRow.id)
    .select("*, organisations(name, org_type)")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Consent permission not found.", status: 404 };
  }

  const consent = mapConsentRow(data as Record<string, unknown>);

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "patient",
    patientId: patientRow.id as string,
    action: isActive ? "consent.restore" : "consent.revoke",
    resourceType: "patient_consents",
    resourceId: consent.id,
    accessContext: "patient_self",
    metadata: {
      granteeName: consent.granteeName,
      scope: consent.scope,
    },
  });

  return { ok: true, consent };
}

export async function deletePatientConsent(
  actor: AuthenticatedActor,
  consentId: string
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!isValidUuid(consentId)) {
    return { ok: false, error: "Invalid consent identifier.", status: 400 };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Database connection is not configured.", status: 503 };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!patientRow?.id) {
    return { ok: false, error: "Patient profile not found.", status: 404 };
  }

  const { data: deleted, error } = await supabase
    .from("patient_consents")
    .delete()
    .eq("id", consentId)
    .eq("patient_id", patientRow.id)
    .select("id")
    .maybeSingle();

  if (error || !deleted) {
    return { ok: false, error: "Consent permission not found.", status: 404 };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "patient",
    patientId: patientRow.id as string,
    action: "consent.delete",
    resourceType: "patient_consents",
    resourceId: consentId,
    accessContext: "patient_self",
  });

  return { ok: true };
}

function formatAuditEventRow(row: Record<string, unknown>): PatientAccessHistoryItem {
  const action = String(row.action ?? "activity");
  const metadata = (row.metadata as Record<string, unknown> | null) ?? {};
  const granteeName =
    typeof metadata.granteeName === "string" ? metadata.granteeName : null;

  let label = "Account or record activity";
  let detail = "Recorded automatically in your Eleehia privacy log.";
  let category: PatientAccessHistoryItem["category"] = "record";

  if (action === "consent.grant") {
    label = granteeName
      ? `Shared access with ${granteeName}`
      : "Granted record sharing access";
    detail = "Explicit consent created by you.";
    category = "consent";
  } else if (action === "consent.revoke") {
    label = granteeName
      ? `Revoked access for ${granteeName}`
      : "Revoked record sharing access";
    detail = "Access was turned off immediately.";
    category = "consent";
  } else if (action === "consent.restore") {
    label = granteeName
      ? `Restored access for ${granteeName}`
      : "Restored record sharing access";
    detail = "Sharing permission was re-enabled by you.";
    category = "consent";
  } else if (action === "consent.delete") {
    label = "Removed sharing permission";
    detail = "Consent entry was permanently deleted from your list.";
    category = "consent";
  } else if (action.startsWith("phr.") || action.includes("record")) {
    label = "Health record accessed or updated";
    detail = "Recorded in your personal health timeline.";
    category = "record";
  } else if (action.startsWith("ai.")) {
    label = "Health Guide consultation";
    detail = "Private session visible only to your account.";
    category = "security";
  } else if (action.includes("prescription") || action.includes("lab")) {
    label = "Clinical care update";
    detail = "Authorised clinical workflow event.";
    category = "clinical";
  } else if (action.includes("family") || action.includes("maternal")) {
    label = "Family or maternal profile update";
    detail = "Updated by you in your patient portal.";
    category = "record";
  }

  const rawContext = String(row.access_context ?? "patient_self");
  const accessContext =
    rawContext === "patient_self"
      ? "You"
      : rawContext === "explicit_patient_consent"
        ? "Approved Consent"
        : rawContext === "verified_caregiver"
          ? "Linked Caregiver"
          : rawContext.replace(/_/g, " ");

  return {
    id: String(row.id),
    action,
    label,
    detail,
    accessContext,
    createdAt: String(row.created_at),
    category,
  };
}

export async function listPatientAccessHistory(
  actor: AuthenticatedActor,
  limit = 15
): Promise<PatientAccessHistoryItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", actor.userId)
    .maybeSingle();

  const query = supabase
    .from("audit_logs")
    .select("id, action, resource_type, access_context, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  const { data: rows, error } = patientRow?.id
    ? await query.or(
        `patient_id.eq.${patientRow.id},actor_user_id.eq.${actor.userId}`
      )
    : await query.eq("actor_user_id", actor.userId);

  if (error || !rows) return [];

  return rows.map((r) => formatAuditEventRow(r as Record<string, unknown>));
}
