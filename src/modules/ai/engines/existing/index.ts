import { CLINICAL_RED_FLAGS } from "@/modules/ai/knowledge/red-flags";
import {
  MEDICAL_KNOWLEDGE_BASE,
  type MedicalKnowledgeEntry,
} from "@/modules/ai/knowledge/clinical-conditions";
import { extractClinicalLabFindings } from "@/modules/ai/knowledge/lab-reference-ranges";
import { MEDICATION_SAFETY_BASE } from "@/modules/ai/knowledge/medication-safety";
import type { EleehiaAIRequest, EleehiaAIResponse } from "@/modules/ai/engine";

/**
 * Engine A — Existing Eleehia Deterministic Clinical Intelligence Engine.
 * Preserved 100% intact: deterministic red-flag triage, 13+ numeric lab marker
 * extraction, 15 researched clinical topics, and 7 drug safety profiles.
 */

export const ELEEHIA_SAFETY_DISCLAIMER =
  "Eleehia AI provides evidence-based educational health guidance and document explanations only. It is not a licensed doctor, cannot issue definitive diagnoses, and cannot prescribe medication. Always confirm clinical decisions with a qualified healthcare professional.";

export function retrieveMedicalKnowledge(query: string): MedicalKnowledgeEntry[] {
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

export function runExistingEleehiaEngine(params: {
  request: EleehiaAIRequest;
  startedAt: number;
}): {
  response: EleehiaAIResponse;
  matchedConditions: MedicalKnowledgeEntry[];
} {
  const { request, startedAt } = params;
  const engineVersion = process.env.ELEEHIA_AI_MODEL || "eleehia-med-v2";

  const triggeredRedFlags = CLINICAL_RED_FLAGS.filter((rule) =>
    rule.pattern.test(request.message)
  );
  const parsedLabMetrics = extractClinicalLabFindings(request.message);
  const hasUrgentMetric = parsedLabMetrics.some((m) => m.status === "urgent");
  const redFlagDetected = triggeredRedFlags.length > 0 || hasUrgentMetric;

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

  return {
    matchedConditions,
    response: {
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
      safetyDisclaimer: ELEEHIA_SAFETY_DISCLAIMER,
      provenanceTag: "ai_extracted",
      latencyMs: Date.now() - startedAt,
    },
  };
}
