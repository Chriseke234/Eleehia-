import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { getHospitalSnapshot } from "@/modules/hospitals/service";
import type { AuthenticatedActor } from "@/types/domain";
import type { ProvenanceContextItem } from "@/modules/ai/types";

/**
 * Eleehia AI — Controlled Context & RAG Builder (Phase 3 — Spec Section 5)
 *
 * Enforces strict data minimisation and provenance tagging:
 * - Never sends unnecessary PII (emails, phone numbers, home addresses) to LLMs.
 * - Verifies actor permissions before retrieving any patient or hospital context.
 * - Retains sourceType & citation on every retrieved item.
 */

/**
 * Retrieves matching verified clinical knowledge rows from Supabase PostgreSQL
 * (`public.ai_medical_knowledge` full-text search) when available.
 */
export async function retrieveSupabaseKnowledgeContext(
  query: string
): Promise<ProvenanceContextItem[]> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return [];

    const cleaned = query
      .replace(/[^\w\s]/g, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 6)
      .join(" | ");

    if (!cleaned) return [];

    const { data } = await supabase
      .from("ai_medical_knowledge")
      .select("topic, summary, evidence_source")
      .eq("is_active", true)
      .textSearch("search_vector", cleaned, { type: "websearch" })
      .limit(3);

    return (data ?? []).map((row) => ({
      sourceType: "verified_medical_knowledge",
      label: row.topic as string,
      content: row.summary as string,
      citation: row.evidence_source as string,
    }));
  } catch {
    return [];
  }
}

/**
 * Builds minimised, provenance-tagged Personal Health Record (PHR) context
 * strictly for the authenticated patient themselves.
 * Deliberately excludes direct identifiers (email, phone, address, full name).
 */
export async function buildAuthorisedPatientContext(
  actor: AuthenticatedActor
): Promise<ProvenanceContextItem[]> {
  const snapshot = await getPatientSnapshot(actor);
  const items: ProvenanceContextItem[] = [];

  if (
    snapshot.patientProfile.bloodGroup !== "Not set" ||
    snapshot.patientProfile.genotype !== "Not set"
  ) {
    items.push({
      sourceType: "patient_authorised_record",
      label: "Basic Clinical Profile (De-identified)",
      content: `Blood group: ${snapshot.patientProfile.bloodGroup}; Genotype: ${snapshot.patientProfile.genotype}.`,
    });
  }

  for (const rec of snapshot.records.slice(0, 5)) {
    items.push({
      sourceType: "patient_authorised_record",
      label: `${rec.title} (${rec.provenance})`,
      content: rec.summary.slice(0, 260),
      citation: rec.sourceInstitution || rec.authorName,
    });
  }

  for (const med of snapshot.medications.slice(0, 5)) {
    items.push({
      sourceType: "patient_authorised_record",
      label: `Active Medication: ${med.name} (${med.provenance})`,
      content: `${med.dosage}, ${med.frequency}.`,
    });
  }

  return items;
}

/**
 * Builds aggregate, organisation-scoped operational context for hospital admins.
 * Strictly prohibits including individual patient clinical records or PHI.
 */
export async function buildHospitalOperationalContext(
  actor: AuthenticatedActor
): Promise<{
  allowed: boolean;
  organisationName: string;
  contextItems: ProvenanceContextItem[];
}> {
  if (!canAccessWorkspace(actor.roles, "hospital")) {
    return { allowed: false, organisationName: "", contextItems: [] };
  }

  const snapshot = await getHospitalSnapshot(actor);
  const totalClinicians = snapshot.departments.reduce(
    (sum, d) => sum + d.activeClinicians,
    0
  );
  const totalDailyCapacity = snapshot.departments.reduce(
    (sum, d) => sum + d.dailyCapacity,
    0
  );
  const enabledModuleNames = snapshot.modules
    .filter((m) => m.enabled)
    .map((m) => m.label);

  const contextItems: ProvenanceContextItem[] = [
    {
      sourceType: "hospital_operational_data",
      label: "Facility Summary",
      content: `${snapshot.hospitalProfile.name} (${snapshot.hospitalProfile.city}) — verification status: ${snapshot.hospitalProfile.verificationStatus}.`,
    },
    {
      sourceType: "hospital_operational_data",
      label: "Departments & Capacity",
      content: `${snapshot.departments.length} active department(s), ${totalClinicians} clinician(s), estimated daily slot capacity: ${totalDailyCapacity}. Departments: ${
        snapshot.departments.map((d) => d.name).join(", ") || "None configured yet"
      }.`,
    },
    {
      sourceType: "hospital_operational_data",
      label: "Care Team & Enabled Modules",
      content: `${snapshot.staff.length} active staff member(s). Enabled modules: ${enabledModuleNames.join(", ")}.`,
    },
  ];

  return {
    allowed: true,
    organisationName: snapshot.hospitalProfile.name,
    contextItems,
  };
}
