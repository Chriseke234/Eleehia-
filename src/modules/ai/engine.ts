import { z } from "zod";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * Eleehia Own AI Engine — Server-Side Orchestration Layer
 * Architecture Spec Section 9:
 * - Provider-independent architecture owned by Eleehia (`eleehia-med-v1`).
 * - Supports Eleehia's native clinical reasoning & safety engine out-of-the-box,
 *   plus seamless routing to Eleehia's own hosted/fine-tuned model endpoint
 *   (`ELEEHIA_AI_MODE=hosted` + `ELEEHIA_AI_ENDPOINT`) with zero frontend changes.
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
  safetyDisclaimer: string;
  provenanceTag: "ai_extracted";
  latencyMs: number;
}

interface RedFlagRule {
  category: string;
  pattern: RegExp;
  guidance: string;
}

const RED_FLAG_RULES: RedFlagRule[] = [
  {
    category: "cardiopulmonary_emergency",
    pattern:
      /\b(chest pain|crushing chest|shortness of breath|can'?t breathe|difficulty breathing|gasping|blue lips)\b/i,
    guidance:
      "Chest pain or difficulty breathing requires immediate emergency medical evaluation.",
  },
  {
    category: "neurological_emergency",
    pattern:
      /\b(face droop|slurred speech|sudden weakness|one side weak|seizure|convulsion|unconscious|fainted|stiff neck)\b/i,
    guidance:
      "Sudden neurological symptoms, seizures, or loss of consciousness require urgent emergency care.",
  },
  {
    category: "obstetric_emergency",
    pattern:
      /\b(heavy bleeding.*pregnan|pregnan.*bleeding|reduced fetal movement|baby not moving|severe headache.*pregnan|blurred vision.*pregnan)\b/i,
    guidance:
      "Warning signs during pregnancy should be evaluated urgently at an obstetric emergency unit.",
  },
  {
    category: "severe_bleeding_or_allergy",
    pattern:
      /\b(uncontrolled bleeding|vomiting blood|coughing blood|swollen tongue|throat closing|anaphylaxis)\b/i,
    guidance:
      "Severe bleeding or throat/tongue swelling is a medical emergency.",
  },
];

const CLINICAL_TERM_GLOSSARY: Array<{
  pattern: RegExp;
  label: string;
  explanation: string;
  question: string;
}> = [
  {
    pattern: /\b(hba1c|glycated haemoglobin|a1c)\b/i,
    label: "HbA1c (3-Month Blood Sugar Average)",
    explanation:
      "Measures average blood glucose over the past 2–3 months. Typical reference: below 5.7% normal, 5.7%–6.4% pre-diabetes range, 6.5% or higher requires clinician evaluation for diabetes.",
    question: "What is my personal target HbA1c range and when should I repeat it?",
  },
  {
    pattern: /\b(haemoglobin|hemoglobin|\bhb\b|\bpcv\b)\b/i,
    label: "Haemoglobin / PCV",
    explanation:
      "Indicates the oxygen-carrying capacity of red blood cells. Low levels can point toward anaemia (such as iron deficiency or malaria-related anaemia) and should be interpreted alongside MCV and clinical history.",
    question: "Are my red blood cell indices normal, or do I need iron/folate evaluation?",
  },
  {
    pattern: /\b(ldl|cholesterol|lipid)\b/i,
    label: "LDL Cholesterol & Lipid Profile",
    explanation:
      "LDL is often called 'low-density' cholesterol; elevated levels over time increase cardiovascular risk. Doctors interpret LDL alongside blood pressure, age, and overall heart risk.",
    question: "Based on my overall cardiovascular risk, are dietary changes enough or is medication needed?",
  },
  {
    pattern: /\b(blood pressure|\bbp\b|hypertension|1[3-9]\d\/\d{2,3})\b/i,
    label: "Blood Pressure Reading",
    explanation:
      "Blood pressure has two numbers: systolic (top) and diastolic (bottom). Readings consistently at or above 140/90 mmHg warrant structured review with a clinician. Always measure after resting 5 minutes.",
    question: "Should I keep a 7-day morning and evening home blood pressure log before my visit?",
  },
  {
    pattern: /\b(malaria|rdt|mp\+|plasmodium)\b/i,
    label: "Malaria Testing & Fever",
    explanation:
      "A confirmed Malaria RDT or blood film microscopy helps guide appropriate artemisinin-based therapy (ACT). Persistent fever with a negative malaria test should be evaluated for other infections.",
    question: "Was malaria confirmed by RDT or microscopy, and what warning signs mean I should return early?",
  },
  {
    pattern: /\b(genotype|aa|as|ss|sickle)\b/i,
    label: "Haemoglobin Genotype",
    explanation:
      "Genotype (AA, AS, SS, AC, SC) describes inherited haemoglobin variants. Knowing both partners' genotypes is essential for family planning, and individuals with SS/SC benefit from specialist haematology care.",
    question: "Has my genotype been confirmed by haemoglobin electrophoresis or HPLC?",
  },
];

const SAFETY_DISCLAIMER =
  "Eleehia AI provides educational health guidance and document explanations only. It is not a licensed doctor, cannot issue definitive diagnoses, and cannot prescribe medication. Always confirm clinical decisions with a qualified healthcare professional.";

/**
 * Extracts structured numeric lab values from pasted lab report text.
 */
function parseDocumentMetrics(text: string): EleehiaAIResponse["keyFindings"] {
  const findings: EleehiaAIResponse["keyFindings"] = [];

  const hbMatch = text.match(/(?:haemoglobin|hemoglobin|hb)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g\/dl)?/i);
  if (hbMatch) {
    const val = parseFloat(hbMatch[1]);
    findings.push({
      label: "Haemoglobin",
      value: `${val} g/dL`,
      status: val < 11.5 ? "attention" : val > 17.5 ? "attention" : "normal",
      explanation:
        val < 11.5
          ? "Below typical adult reference range (11.5–15.5 g/dL for women, 13.0–17.0 g/dL for men). Discuss possible anaemia causes with your doctor."
          : "Within typical adult reference range. Confirm against your laboratory's printed range.",
    });
  }

  const fbgMatch = text.match(/(?:fasting\s*(?:blood\s*)?glucose|fbg)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  if (fbgMatch) {
    const val = parseFloat(fbgMatch[1]);
    findings.push({
      label: "Fasting Blood Glucose",
      value: `${val} mg/dL`,
      status: val >= 126 ? "attention" : val >= 100 ? "attention" : "normal",
      explanation:
        val < 100
          ? "Within typical normal fasting range (70–99 mg/dL)."
          : val < 126
            ? "In the borderline/impaired fasting glucose range (100–125 mg/dL). Discuss follow-up testing with your clinician."
            : "Above typical fasting threshold (≥126 mg/dL). Arrange prompt clinician review.",
    });
  }

  const ldlMatch = text.match(/ldl(?:\s*cholesterol)?\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  if (ldlMatch) {
    const val = parseFloat(ldlMatch[1]);
    findings.push({
      label: "LDL Cholesterol",
      value: `${val} mg/dL`,
      status: val >= 130 ? "attention" : "normal",
      explanation:
        val < 100
          ? "Optimal LDL range (<100 mg/dL)."
          : "Above optimal (<100 mg/dL). Your doctor will evaluate this alongside your blood pressure and overall cardiovascular profile.",
    });
  }

  const bpMatch = text.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mmhg)?\b/i);
  if (bpMatch) {
    const sys = parseInt(bpMatch[1], 10);
    const dia = parseInt(bpMatch[2], 10);
    const isUrgent = sys >= 180 || dia >= 120;
    const isElevated = sys >= 140 || dia >= 90;
    findings.push({
      label: "Blood Pressure",
      value: `${sys}/${dia} mmHg`,
      status: isUrgent ? "urgent" : isElevated ? "attention" : "normal",
      explanation: isUrgent
        ? "Critically elevated blood pressure (≥180/120 mmHg). Seek urgent medical attention immediately."
        : isElevated
          ? "Elevated above 140/90 mmHg. Share your readings with your doctor to review treatment."
          : "Within an acceptable range for most adults; confirm your individual target with your clinician.",
    });
  }

  const hba1cMatch = text.match(/hba1c\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  if (hba1cMatch) {
    const val = parseFloat(hba1cMatch[1]);
    findings.push({
      label: "HbA1c",
      value: `${val}%`,
      status: val >= 6.5 ? "attention" : val >= 5.7 ? "attention" : "normal",
      explanation:
        val < 5.7
          ? "Within the typical non-diabetic reference range (<5.7%)."
          : "Elevated above 5.7%. Discuss confirmation and monitoring plan with your doctor.",
    });
  }

  return findings;
}

/**
 * Core Eleehia AI Orchestrator.
 * Routes to Eleehia's hosted endpoint when `ELEEHIA_AI_MODE=hosted`,
 * otherwise executes Eleehia's built-in clinical reasoning & safety engine.
 */
export async function runEleehiaAI(params: {
  request: EleehiaAIRequest;
  actorUserId: string | null;
}): Promise<EleehiaAIResponse> {
  const startedAt = Date.now();
  const { request, actorUserId } = params;
  const engineVersion = process.env.ELEEHIA_AI_MODEL || "eleehia-med-v1";

  // 1. Always run deterministic clinical red-flag safety screening FIRST
  const triggeredRedFlags = RED_FLAG_RULES.filter((rule) =>
    rule.pattern.test(request.message)
  );
  const parsedMetrics =
    request.mode === "document_reader"
      ? parseDocumentMetrics(request.message)
      : parseDocumentMetrics(request.message);

  const hasUrgentMetric = parsedMetrics.some((m) => m.status === "urgent");
  const redFlagDetected = triggeredRedFlags.length > 0 || hasUrgentMetric;

  // 2. If a hosted Eleehia model endpoint is configured and no immediate override blocks it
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
          safetyPolicy: "eleehia-clinical-v1",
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
            keyFindings: hostedPayload.keyFindings ?? parsedMetrics,
            questionsForDoctor: hostedPayload.questionsForDoctor ?? [],
            nextSteps: hostedPayload.nextSteps ?? [],
            safetyDisclaimer: SAFETY_DISCLAIMER,
            provenanceTag: "ai_extracted",
            latencyMs: Date.now() - startedAt,
          };
        }
      }
    } catch {
      // Gracefully fall back to Eleehia's native engine on network/timeout issues
    }
  }

  // 3. Eleehia Native Clinical Intelligence Engine
  const matchedTerms = CLINICAL_TERM_GLOSSARY.filter((entry) =>
    entry.pattern.test(request.message)
  );

  const keyFindings: EleehiaAIResponse["keyFindings"] = [
    ...triggeredRedFlags.map((rf) => ({
      label: "Urgent Safety Signal Detected",
      status: "urgent" as const,
      explanation: rf.guidance,
    })),
    ...parsedMetrics,
    ...matchedTerms.map((t) => ({
      label: t.label,
      status: "info" as const,
      explanation: t.explanation,
    })),
  ];

  if (keyFindings.length === 0) {
    keyFindings.push({
      label:
        request.mode === "document_reader"
          ? "General Document Overview"
          : "Symptom & Health Context",
      status: "info",
      explanation:
        request.mode === "document_reader"
          ? "No standard numeric lab markers were automatically matched, so a clinician should review the original document directly."
          : "Because many health concerns share overlapping symptoms, a qualified clinician needs a full history and physical examination to confirm the cause.",
    });
  }

  const urgencyLevel: EleehiaAIResponse["urgencyLevel"] = redFlagDetected
    ? "urgent_care_escalation"
    : parsedMetrics.some((m) => m.status === "attention")
      ? "prompt_review"
      : "routine";

  const headline = redFlagDetected
    ? "Urgent Medical Attention Recommended"
    : request.mode === "document_reader"
      ? "Plain-Language Medical Document Summary"
      : "Eleehia AI Health Guidance & Consultation Prep";

  const summary = redFlagDetected
    ? "Your message mentions symptoms or measurements that can signal a medical emergency. Please seek immediate in-person emergency care at the nearest hospital, or call Nigerian emergency services (112 nationwide / 767 in Lagos) right away."
    : request.mode === "document_reader"
      ? `Eleehia AI reviewed your document text and highlighted ${keyFindings.length} structured point(s) in plain language. Items marked for attention should be confirmed against your laboratory's reference range with your doctor.`
      : "Here is structured educational context based on what you shared, along with focused questions you can take into your next consultation. This summary is tagged as AI-generated and does not replace a clinician's assessment.";

  const questionsForDoctor = Array.from(
    new Set([
      ...matchedTerms.map((t) => t.question),
      "Which specific warning signs would mean I should seek urgent care sooner?",
      "Do any of my current medications or allergies affect my recommended next steps?",
    ])
  ).slice(0, 4);

  const nextSteps = redFlagDetected
    ? [
        "Go to the nearest hospital emergency unit immediately or call 112 (or 767 in Lagos).",
        "Do not drive yourself if you feel faint, short of breath, or have chest pain.",
        "Share your Eleehia Health ID and allergy list with the emergency triage team.",
      ]
    : [
        "Save this summary to prepare for your appointment, while keeping the original verified document intact.",
        "Book a consultation with a verified clinician via Eleehia Find Care if symptoms persist or worsen.",
        "Never start, stop, or change prescription medication without your doctor's or pharmacist's advice.",
      ];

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
    },
  });

  return response;
}
