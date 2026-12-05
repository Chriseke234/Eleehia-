import { z } from "zod";
import { recordAuditEvent } from "@/lib/security/audit";
import { getConfiguredProviderChain } from "@/modules/ai/providers/registry";
import { runPostSafetyCheck } from "@/modules/ai/safety/post-check";
import type { LLMProvider } from "@/modules/ai/types";

/**
 * Eleehia AI — Clinical & Administrative Assistance Module (Phase 4 Hybrid)
 * Architecture Spec Section 4D & 9:
 * - Uses Engine A deterministic SOAP structuring + optional Engine B LLM polish.
 * - Falls back automatically to Engine A if no LLM is configured or on error.
 * - Explicitly marked `ai_extracted` with `requiresClinicianSignOff: true`.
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

const CLINICIAN_SOAP_SYSTEM_PROMPT = `You are a clinical documentation assistant for verified doctors on Eleehia.
Convert the doctor's brief intake notes into a concise SOAP draft and a warm, plain-English patient take-home summary.
Never invent vitals, lab values, or diagnoses not present in the doctor's notes.
Respond ONLY with valid JSON:
{
  "subjective": "...",
  "objective": "...",
  "assessmentDraft": "...",
  "planDraft": "...",
  "patientTakeHomeSummary": "..."
}`;

export async function runClinicalAdminAssist(params: {
  request: ClinicalAssistRequest;
  actorUserId: string;
  providersOverride?: LLMProvider[];
}): Promise<ClinicalAssistResponse> {
  const startedAt = Date.now();
  const { request, actorUserId, providersOverride } = params;
  const engineVersion = process.env.ELEEHIA_AI_MODEL || "eleehia-med-v2";

  // Engine A deterministic baseline SOAP draft (guaranteed fallback)
  const hasElevatedBp = /\b(1[4-9]\d|2\d\d)\s*\/\s*(9\d|1\d\d)\b/.test(
    `${request.vitals ?? ""} ${request.rawNotes}`
  );
  const mentionsLab = /\b(lab|fbc|hba1c|glucose|lipid|malaria|scan|ultrasound)\b/i.test(
    request.rawNotes
  );

  let soapSummary = {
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

  let patientTakeHomeSummary = `During your consultation for "${request.chiefComplaint}", your doctor reviewed your symptoms and updated your care plan. Please follow your agreed medication schedule, keep track of any new symptoms, and attend your scheduled follow-up visit.`;

  // Engine B LLM Enhancement (when configured) with graceful fallback to Engine A
  const providers = providersOverride ?? getConfiguredProviderChain();
  for (const provider of providers) {
    if (!provider.isAvailable()) continue;
    try {
      const llmRes = await provider.generate({
        messages: [
          { role: "system", content: CLINICIAN_SOAP_SYSTEM_PROMPT },
          {
            role: "user",
            content: `Chief complaint: ${request.chiefComplaint}\nVitals: ${
              request.vitals || "Not provided"
            }\nClinician notes: ${request.rawNotes}`,
          },
        ],
        temperature: 0.2,
        maxTokens: 600,
        jsonMode: true,
      });

      const parsed = JSON.parse(llmRes.text) as Partial<
        ClinicalAssistResponse["soapSummary"] & {
          patientTakeHomeSummary: string;
        }
      >;

      if (parsed.subjective && parsed.assessmentDraft && parsed.planDraft) {
        soapSummary = {
          subjective: parsed.subjective,
          objective: parsed.objective || soapSummary.objective,
          assessmentDraft: parsed.assessmentDraft,
          planDraft: parsed.planDraft,
        };
      }
      if (parsed.patientTakeHomeSummary) {
        const post = runPostSafetyCheck(parsed.patientTakeHomeSummary);
        patientTakeHomeSummary = post.sanitisedSummary;
      }
      break;
    } catch {
      continue;
    }
  }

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
