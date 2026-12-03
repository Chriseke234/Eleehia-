import { z } from "zod";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * Eleehia AI — Clinical & Administrative Assistance Module (Phase 3)
 * Architecture Spec Section 9:
 * - Assists authorised healthcare professionals with structured SOAP summaries,
 *   follow-up preparation, and patient-friendly care instructions.
 * - Explicitly marked `ai_extracted` — clinicians remain 100% responsible for
 *   reviewing and signing all clinical documentation.
 */

export const clinicalAssistRequestSchema = z.object({
  patientName: z.string().trim().min(2).max(120),
  chiefComplaint: z.string().trim().min(5).max(500),
  rawNotes: z.string().trim().min(10).max(5000),
  vitals: z.string().trim().max(300).optional(),
});

export type ClinicalAssistRequest = z.infer<typeof clinicalAssistRequestSchema>;

export interface ClinicalAssistResponse {
  engineVersion: string;
  provenanceTag: "ai_extracted";
  requiresClinicianSignOff: true;
  soapSummary: {
    subjective: string;
    objective: string;
    assessmentDraft: string;
    planDraft: string;
  };
  patientTakeHomeSummary: string;
  followUpChecklist: string[];
  latencyMs: number;
}

export async function runClinicalAdminAssist(params: {
  request: ClinicalAssistRequest;
  actorUserId: string;
}): Promise<ClinicalAssistResponse> {
  const startedAt = Date.now();
  const { request, actorUserId } = params;
  const engineVersion = process.env.ELEEHIA_AI_MODEL || "eleehia-med-v1";

  const hasElevatedBp = /\b(1[4-9]\d|2\d\d)\s*\/\s*(9\d|1\d\d)\b/.test(
    `${request.vitals ?? ""} ${request.rawNotes}`
  );
  const mentionsLab = /\b(lab|fbc|hba1c|glucose|lipid|malaria|scan|ultrasound)\b/i.test(
    request.rawNotes
  );

  const soapSummary = {
    subjective: `${request.patientName} presented with: ${request.chiefComplaint}. Clinician intake context: ${request.rawNotes.slice(0, 260)}${request.rawNotes.length > 260 ? "..." : ""}`,
    objective: request.vitals?.trim()
      ? `Recorded vitals/observations: ${request.vitals.trim()}.`
      : "Vitals not entered in draft; verify recorded vitals before finalising note.",
    assessmentDraft: hasElevatedBp
      ? "Elevated blood pressure reading noted in clinical intake. Requires clinician review of trend, adherence, and secondary factors."
      : "Clinical presentation documented for physician assessment. Confirm working diagnosis and differential before signing.",
    planDraft: mentionsLab
      ? "1. Review pending/ordered diagnostic investigations. 2. Confirm medication regimen and safety checks. 3. Schedule structured follow-up and share patient-friendly care plan."
      : "1. Confirm clinical management plan and any required prescriptions. 2. Provide red-flag return precautions. 3. Arrange appropriate follow-up interval.",
  };

  const patientTakeHomeSummary = `During your consultation for "${request.chiefComplaint}", your doctor reviewed your symptoms and updated your care plan. Please follow your agreed medication schedule, keep track of any new symptoms, and attend your scheduled follow-up visit.`;

  const followUpChecklist = [
    "Verify patient allergies and active medications before issuing prescriptions.",
    "Confirm whether laboratory orders or referrals should be linked to this consultation.",
    "Review and edit this AI draft before saving as a clinician-authored clinical record.",
  ];

  await recordAuditEvent({
    actorUserId,
    actorRole: "healthcare_professional",
    action: "ai.clinical_admin_assist",
    resourceType: "ai_interactions",
    accessContext: "clinical_admin_assist",
    metadata: { engineVersion },
  });

  return {
    engineVersion,
    provenanceTag: "ai_extracted",
    requiresClinicianSignOff: true,
    soapSummary,
    patientTakeHomeSummary,
    followUpChecklist,
    latencyMs: Date.now() - startedAt,
  };
}
