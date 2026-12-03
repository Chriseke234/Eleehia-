import { z } from "zod";
import { recordAuditEvent } from "@/lib/security/audit";
import { CLINICAL_RED_FLAGS } from "@/modules/ai/knowledge/red-flags";
import {
  MEDICAL_KNOWLEDGE_BASE,
  type MedicalKnowledgeEntry,
} from "@/modules/ai/knowledge/clinical-conditions";
import { extractClinicalLabFindings } from "@/modules/ai/knowledge/lab-reference-ranges";
import { MEDICATION_SAFETY_BASE } from "@/modules/ai/knowledge/medication-safety";

/**
 * Eleehia Own AI Engine (eleehia-med-v2) — Server-Side Orchestration Layer
 * Architecture Spec Section 9:
 * - Grounded in Eleehia's researched clinical knowledge base (WHO, NCDC Nigeria,
 *   ADA, ACOG, KDIGO, ESC/ESH, NICE, Nigeria FMOH).
 * - Supports Eleehia's native clinical reasoning & retrieval engine out-of-the-box,
 *   plus seamless routing to Eleehia's hosted/fine-tuned model endpoint
 *   (`ELEEHIA_AI_MODE=hosted` + `ELEEHIA_AI_ENDPOINT`).
 * - Enforces strict clinical safety boundaries:
 *   1. Never presents itself as a licensed doctor.
 *   2. Never issues definitive diagnoses or autonomous prescriptions.
 *   3. Always communicates uncertainty and flags urgent-care red signs.
 *   4. AI-extracted outputs are clearly tagged and never overwrite verified clinical records.
 */

export const aiCompanionRequestSchema = z.object({
  mode: z.enum(["companion", "document_reader"]),
  message: z
    .string()
    .trim()
    .min(3, "Please enter a question, symptom description, or document text.")
    .max(6000, "Input is too long. Please keep it under 6,000 characters."),
  patientContext: z
    .object({
      ageGroup: z.string().optional(),
      isPregnant: z.boolean().optional(),
      knownAllergies: z.array(z.string()).optional(),
    })
    .optional(),
});

export type EleehiaAIRequest = z.infer<typeof aiCompanionRequestSchema>;

export interface EleehiaAIResponse {
  engineVersion: string;
  mode: "companion" | "document_reader";
  urgencyLevel: "routine" | "prompt_review" | "urgent_care_escalation";
  redFlagDetected: boolean;
  headline: string;
  summary: string;
  keyFindings: Array<{
    label: string;
    value?: string;
    status: "normal" | "attention" | "urgent" | "info";
    explanation: string;
  }>;
  questionsForDoctor: string[];
  nextSteps: string[];
  evidenceSources: string[];
  knowledgeTopicsMatched: string[];
  safetyDisclaimer: string;
  provenanceTag: "ai_extracted";
  latencyMs: number;
}

const SAFETY_DISCLAIMER =
  "Eleehia AI provides evidence-based educational health guidance and document explanations only. It is not a licensed doctor, cannot issue definitive diagnoses, and cannot prescribe medication. Always confirm clinical decisions with a qualified healthcare professional.";

/**
 * Scores and retrieves the top matching researched medical knowledge entries.
 */
function retrieveMedicalKnowledge(query: string): MedicalKnowledgeEntry[] {
  const lower = query.toLowerCase();
  const scored = MEDICAL_KNOWLEDGE_BASE.map((entry) => {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length >= 6 ? 3 : 2;
      }
    }
    if (lower.includes(entry.topic.toLowerCase())) {
      score += 4;
    }
    return { entry, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.map((s) => s.entry);
}

/**
 * Core Eleehia AI Orchestrator (eleehia-med-v2).
 */
export async function runEleehiaAI(params: {
  request: EleehiaAIRequest;
  actorUserId: string | null;
}): Promise<EleehiaAIResponse> {
  const startedAt = Date.now();
  const { request, actorUserId } = params;
  const engineVersion = process.env.ELEEHIA_AI_MODEL || "eleehia-med-v2";

  // 1. Deterministic emergency red-flag clinical triage FIRST
  const triggeredRedFlags = CLINICAL_RED_FLAGS.filter((rule) =>
    rule.pattern.test(request.message)
  );

  // 2. Numeric laboratory marker extraction (13+ standard markers)
  const parsedLabMetrics = extractClinicalLabFindings(request.message);
  const hasUrgentMetric = parsedLabMetrics.some((m) => m.status === "urgent");
  const redFlagDetected = triggeredRedFlags.length > 0 || hasUrgentMetric;

  // 3. Retrieve grounded clinical knowledge & medication safety entries
  const matchedConditions = retrieveMedicalKnowledge(request.message);
  const matchedMedications = MEDICATION_SAFETY_BASE.filter((med) =>
    med.pattern.test(request.message)
  );

  const evidenceSources = Array.from(
    new Set([
      ...triggeredRedFlags.map((rf) => rf.source),
      ...parsedLabMetrics.map((m) => m.source),
      ...matchedConditions.map((c) => c.evidenceSource),
      ...matchedMedications.map((d) => d.source),
    ])
  );

  // 4. Optional hosted Eleehia model routing (when ELEEHIA_AI_MODE=hosted & no emergency override)
  if (
    process.env.ELEEHIA_AI_MODE === "hosted" &&
    process.env.ELEEHIA_AI_ENDPOINT &&
    !redFlagDetected
  ) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        Number(process.env.ELEEHIA_AI_TIMEOUT_MS || 15000)
      );
      const res = await fetch(process.env.ELEEHIA_AI_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.ELEEHIA_AI_API_KEY
            ? { Authorization: `Bearer ${process.env.ELEEHIA_AI_API_KEY}` }
            : {}),
        },
        body: JSON.stringify({
          model: engineVersion,
          mode: request.mode,
          input: request.message,
          groundedContext: matchedConditions.map((c) => ({
            topic: c.topic,
            summary: c.summary,
            source: c.evidenceSource,
          })),
          safetyPolicy: "eleehia-clinical-v2",
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const hostedPayload = (await res.json()) as Partial<EleehiaAIResponse>;
        if (hostedPayload.summary) {
          return {
            engineVersion,
            mode: request.mode,
            urgencyLevel: hostedPayload.urgencyLevel ?? "routine",
            redFlagDetected: false,
            headline: hostedPayload.headline ?? "Eleehia AI Health Summary",
            summary: hostedPayload.summary,
            keyFindings: hostedPayload.keyFindings ?? parsedLabMetrics,
            questionsForDoctor: hostedPayload.questionsForDoctor ?? [],
            nextSteps: hostedPayload.nextSteps ?? [],
            evidenceSources:
              hostedPayload.evidenceSources ?? evidenceSources,
            knowledgeTopicsMatched: matchedConditions.map((c) => c.topic),
            safetyDisclaimer: SAFETY_DISCLAIMER,
            provenanceTag: "ai_extracted",
            latencyMs: Date.now() - startedAt,
          };
        }
      }
    } catch {
      // Gracefully fall back to Eleehia's native grounded knowledge engine
    }
  }

  // 5. Build structured findings from Red Flags -> Lab Metrics -> Drug Safety -> Clinical Knowledge
  const keyFindings: EleehiaAIResponse["keyFindings"] = [
    ...triggeredRedFlags.map((rf) => ({
      label: rf.headline,
      status: "urgent" as const,
      explanation: rf.guidance,
    })),
    ...parsedLabMetrics.map((lab) => ({
      label: lab.label,
      value: lab.value,
      status: lab.status,
      explanation: lab.explanation,
    })),
    ...matchedMedications.map((med) => ({
      label: `Medication Safety: ${med.drugName}`,
      value: med.drugClass,
      status: "attention" as const,
      explanation: `${med.educationalSummary} Safety note: ${med.keySafetyNote}`,
    })),
    ...matchedConditions.map((cond) => ({
      label: cond.topic,
      value: cond.category,
      status: "info" as const,
      explanation: `${cond.summary} Key clinical note: ${cond.keyFacts[0]}`,
    })),
  ];

  if (keyFindings.length === 0) {
    keyFindings.push({
      label:
        request.mode === "document_reader"
          ? "General Document Overview"
          : "Clinical Context & Uncertainty",
      status: "info",
      explanation:
        request.mode === "document_reader"
          ? "No standard numeric lab markers were automatically matched, so a clinician should review the original document directly."
          : "Because many health concerns share overlapping symptoms, a qualified clinician needs a full medical history and physical examination to confirm the cause.",
    });
  }

  const urgencyLevel: EleehiaAIResponse["urgencyLevel"] = redFlagDetected
    ? "urgent_care_escalation"
    : parsedLabMetrics.some((m) => m.status === "attention") ||
        matchedMedications.length > 0
      ? "prompt_review"
      : "routine";

  const headline = redFlagDetected
    ? "Urgent Medical Attention Recommended"
    : request.mode === "document_reader"
      ? "Plain-Language Medical Document Summary"
      : matchedConditions.length > 0
        ? `Eleehia AI Guidance: ${matchedConditions[0].topic}`
        : "Eleehia AI Health Guidance & Consultation Prep";

  const summary = redFlagDetected
    ? "Your message mentions symptoms or measurements that can signal a medical emergency. Please seek immediate in-person emergency care at the nearest hospital, or call Nigerian emergency services (112 nationwide / 767 in Lagos) right away."
    : request.mode === "document_reader"
      ? `Eleehia AI reviewed your document text against clinical reference ranges and highlighted ${keyFindings.length} structured point(s). Always confirm borderline or abnormal values against your laboratory's printed range with your doctor.`
      : matchedConditions.length > 0
        ? `Grounded in ${evidenceSources.slice(0, 2).join(" and ")}, here is structured educational context on ${matchedConditions.map((c) => c.topic).join(", ")} along with focused questions for your doctor.`
        : "Here is structured educational context based on what you shared, along with focused questions you can take into your next consultation. This summary is tagged as AI-generated and does not replace a clinician's assessment.";

  const questionsForDoctor = Array.from(
    new Set([
      ...matchedConditions.flatMap((c) => c.questionsForDoctor),
      "Which specific warning signs would mean I should seek urgent care sooner?",
      "Do any of my current medications or allergies affect my recommended next steps?",
    ])
  ).slice(0, 4);

  const nextSteps = redFlagDetected
    ? [
        "Go to the nearest hospital emergency unit immediately or call 112 (or 767 in Lagos).",
        "Do not drive yourself if you feel faint, short of breath, or have chest pain.",
        "Share your Eleehia Health ID, genotype, and allergy list with the emergency triage team.",
      ]
    : [
        ...matchedConditions.slice(0, 1).flatMap((c) => c.keyFacts.slice(0, 2)),
        "Book a consultation with a verified clinician via Eleehia Find Care if symptoms persist or worsen.",
        "Never start, stop, or change prescription medication without your doctor's or pharmacist's advice.",
      ].slice(0, 4);

  const response: EleehiaAIResponse = {
    engineVersion,
    mode: request.mode,
    urgencyLevel,
    redFlagDetected,
    headline,
    summary,
    keyFindings,
    questionsForDoctor,
    nextSteps,
    evidenceSources:
      evidenceSources.length > 0
        ? evidenceSources
        : ["WHO Primary Health Care Guidance"],
    knowledgeTopicsMatched: matchedConditions.map((c) => c.topic),
    safetyDisclaimer: SAFETY_DISCLAIMER,
    provenanceTag: "ai_extracted",
    latencyMs: Date.now() - startedAt,
  };

  await recordAuditEvent({
    actorUserId,
    action: redFlagDetected ? "ai.urgent_care_escalation" : "ai.interaction",
    resourceType: "ai_interactions",
    accessContext: request.mode,
    metadata: {
      engineVersion,
      urgencyLevel,
      findingsCount: keyFindings.length,
      topicsMatched: response.knowledgeTopicsMatched.length,
    },
  });

  return response;
}
