import { CLINICAL_RED_FLAGS } from "@/modules/ai/knowledge/red-flags";
import {
  MEDICAL_KNOWLEDGE_BASE,
  type MedicalKnowledgeEntry,
} from "@/modules/ai/knowledge/clinical-conditions";
import { extractClinicalLabFindings } from "@/modules/ai/knowledge/lab-reference-ranges";
import { MEDICATION_SAFETY_BASE } from "@/modules/ai/knowledge/medication-safety";
import type { EleehiaAIRequest, EleehiaAIResponse } from "@/modules/ai/engine";

/**
 * Engine A — Eleehia Deterministic Clinical Guidance Engine.
 * Provides deterministic red-flag triage, 13+ numeric lab marker extraction,
 * researched chronic & everyday symptom guidance, drug safety profiles,
 * and multi-organisation clinical citations (NHS, CDC, NIH MedlinePlus,
 * NICE, Mayo Clinic, AHA, ADA, NCDC Nigeria, WHO).
 */

export const ELEEHIA_SAFETY_DISCLAIMER =
  "Eleehia Health Guide provides evidence-based educational health guidance and plain-language document explanations only. It is not a licensed doctor, cannot issue definitive diagnoses, and cannot prescribe medication. Always confirm clinical decisions with a qualified healthcare professional.";

const DEFAULT_MULTI_ORG_SOURCES = [
  "NHS Clinical Knowledge Summaries (CKS)",
  "NIH MedlinePlus Patient Education",
  "CDC Clinical & Preventive Guidance",
  "NICE Clinical Guidelines",
];

interface EverydaySymptomGuide {
  topic: string;
  keywords: string[];
  plainExplanation: string;
  practicalTip: string;
  whenToSeeDoctor: string;
  questions: string[];
  sources: string[];
}

const EVERYDAY_SYMPTOM_GUIDES: EverydaySymptomGuide[] = [
  {
    topic: "Headache & Head Pain",
    keywords: ["headache", "migraine", "head pain", "head hurts", "throbbing head"],
    plainExplanation:
      "Most everyday headaches are tension headaches, dehydration, eye strain, poor sleep, or migraines, and they usually ease with rest, water, and a calm environment.",
    practicalTip:
      "Drink plenty of water, rest in a quiet dim room, and note any triggers like skipped meals, stress, or screen time.",
    whenToSeeDoctor:
      "See a doctor if headaches happen frequently, wake you from sleep, or do not improve — and seek urgent care for a sudden 'thunderclap' headache, stiff neck, fever, or vision changes.",
    questions: [
      "Could my headaches be tension-related, migraine, or linked to blood pressure?",
      "What safe pain relief or preventive habits do you recommend for me?",
    ],
    sources: [
      "NHS Headache & Migraine Guidance",
      "NICE Clinical Guideline CG150 (Headaches)",
      "Mayo Clinic Headache Overview",
    ],
  },
  {
    topic: "Cough, Cold & Sore Throat",
    keywords: ["cough", "cold", "catarrh", "sore throat", "runny nose", "flu", "congestion", "phlegm"],
    plainExplanation:
      "Most short-term coughs, runny noses, and sore throats are caused by common viral infections that clear up on their own within 7 to 14 days without antibiotics.",
    practicalTip:
      "Warm fluids, honey in warm water (for adults and children over 1 year), salt-water gargles, and good rest help soothe your throat and airways.",
    whenToSeeDoctor:
      "Book a visit if a cough lasts longer than 3 weeks, comes with persistent high fever, or produces blood or thick green/yellow phlegm with chest discomfort.",
    questions: [
      "Is this likely a viral upper respiratory infection, allergy, or something that needs a chest exam?",
      "Which over-the-counter options are safe for me to relieve congestion or cough?",
    ],
    sources: [
      "NHS Common Cold & Cough Guidance",
      "CDC Respiratory Illness Guidance",
      "NICE Acute Cough Guideline",
    ],
  },
  {
    topic: "Stomach Pain, Indigestion & Nausea",
    keywords: ["stomach", "belly", "abdomen", "abdominal", "nausea", "vomit", "diarrhoea", "diarrhea", "ulcer", "heartburn", "acid reflux", "bloating"],
    plainExplanation:
      "Everyday stomach pain or nausea often comes from acid reflux, gastritis, mild food-borne infection, constipation, or stress, and usually settles with light meals and steady hydration.",
    practicalTip:
      "Sip small amounts of water or oral rehydration solution (ORS) regularly, avoid very spicy, oily, or acidic foods for a day or two, and avoid NSAID painkillers like ibuprofen on an empty stomach.",
    whenToSeeDoctor:
      "See a doctor if pain is sharp or worsening on one side, lasts more than 48 hours, or comes with persistent vomiting, fever, or blood in stool.",
    questions: [
      "Could my symptoms be acid reflux, H. pylori gastritis, or a mild stomach infection?",
      "Should I get a stool or H. pylori test before taking medication?",
    ],
    sources: [
      "NIH MedlinePlus Abdominal Pain & Indigestion",
      "NHS Stomach Ache & Gastroenteritis Guidance",
      "Mayo Clinic Digestive Health Reference",
    ],
  },
  {
    topic: "Fatigue, Weakness & Low Energy",
    keywords: ["tired", "fatigue", "exhausted", "weakness", "weak", "no energy", "drowsy", "sleepy"],
    plainExplanation:
      "Ongoing tiredness is very common and is often linked to poor sleep quality, dehydration, high stress, low iron/anaemia, vitamin D or B12 deficiency, thyroid changes, or blood sugar swings.",
    practicalTip:
      "Track your sleep hours, daily water intake, and meals for a week so your doctor can spot patterns quickly.",
    whenToSeeDoctor:
      "If fatigue lasts more than 2 weeks despite good rest, a simple blood check (Full Blood Count, ferritin/iron, fasting glucose, and thyroid TSH) can quickly pinpoint treatable causes.",
    questions: [
      "Would a Full Blood Count, iron/ferritin, blood sugar, and thyroid check help explain my fatigue?",
      "Could any of my current medications be causing drowsiness or low energy?",
    ],
    sources: [
      "NHS Tiredness & Fatigue Guidance",
      "NIH MedlinePlus Fatigue Overview",
      "Mayo Clinic Fatigue Evaluation",
    ],
  },
  {
    topic: "Back, Muscle & Joint Pain",
    keywords: ["back pain", "waist pain", "joint pain", "knee pain", "muscle ache", "body pain", "arthritis", "sprain"],
    plainExplanation:
      "Most back, neck, and joint aches come from muscle strain, long hours sitting or lifting, or mild joint inflammation, and respond well to gentle movement rather than strict bed rest.",
    practicalTip:
      "Keep gently active with short walks, apply a warm compress for tight muscles (or an ice pack for a fresh swelling), and check your sitting posture.",
    whenToSeeDoctor:
      "See a doctor if pain lasts more than 2 weeks, causes swelling/redness around a joint, or shoots down your leg with numbness or weakness.",
    questions: [
      "Would targeted stretching or physiotherapy help prevent this pain from returning?",
      "What is the safest pain relief option for me given my medical history?",
    ],
    sources: [
      "NICE Low Back Pain & Sciatica Guideline (NG59)",
      "NHS Joint & Back Pain Guidance",
      "CDC Arthritis & Musculoskeletal Care",
    ],
  },
  {
    topic: "Skin Rash, Itching & Allergies",
    keywords: ["rash", "itch", "itchy", "hives", "eczema", "skin", "bumps", "allergy", "allergic"],
    plainExplanation:
      "Skin rashes and itching commonly result from contact irritation (new soaps, creams, or fabrics), mild allergic reactions, heat rash, fungal infections, or dry skin/eczema.",
    practicalTip:
      "Wash gently with fragrance-free cleanser, avoid scratching, keep the area cool and dry, and take a clear photo of the rash in good light so your doctor can see how it looked even if it fades.",
    whenToSeeDoctor:
      "See a clinician if the rash spreads rapidly, blisters, oozes, or comes with fever — and seek emergency care immediately for any lip/tongue swelling or trouble breathing.",
    questions: [
      "Does this rash look allergic, fungal, or inflammatory, and what cream is safest?",
      "Could any new food, soap, or medication have triggered this reaction?",
    ],
    sources: [
      "NHS Skin Rashes & Allergic Reactions",
      "NIH MedlinePlus Skin Conditions",
      "Mayo Clinic Dermatology Patient Guide",
    ],
  },
  {
    topic: "Sleep, Stress & Mental Wellbeing",
    keywords: ["sleep", "insomnia", "anxious", "anxiety", "stress", "worried", "panic", "depressed", "low mood", "overwhelmed"],
    plainExplanation:
      "Stress, anxious thoughts, and poor sleep strongly reinforce each other and can also cause real physical symptoms like tight shoulders, racing heartbeat, headaches, or upset stomach.",
    practicalTip:
      "Keep a consistent wake time, dim screens 45 minutes before bed, limit caffeine after midday, and try slow breathing (inhale 4 seconds, exhale 6 seconds) when feeling tense.",
    whenToSeeDoctor:
      "If stress, low mood, or insomnia lasts more than 2 weeks or interferes with daily life, talking with a doctor or counsellor opens up practical, confidential support.",
    questions: [
      "What practical lifestyle or counselling options can help me sleep better and manage stress?",
      "Should we rule out physical causes like thyroid or iron levels as well?",
    ],
    sources: [
      "NHS Mental Wellbeing & Sleep Guidance",
      "CDC Mental Health & Sleep Hygiene",
      "NICE Anxiety & Depression Guidelines",
    ],
  },
];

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

function matchEverydaySymptomGuides(query: string): EverydaySymptomGuide[] {
  const lower = query.toLowerCase();
  return EVERYDAY_SYMPTOM_GUIDES.filter((guide) =>
    guide.keywords.some((kw) => lower.includes(kw))
  ).slice(0, 2);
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

  // For short follow-ups, fall back to recent user turn context if current text has no direct match
  let matchedConditions = retrieveMedicalKnowledge(request.message);
  let matchedSymptoms = matchEverydaySymptomGuides(request.message);

  if (
    matchedConditions.length === 0 &&
    matchedSymptoms.length === 0 &&
    request.conversationHistory &&
    request.conversationHistory.length > 0
  ) {
    const recentUserText = request.conversationHistory
      .filter((t) => t.role === "user")
      .slice(-2)
      .map((t) => t.content)
      .join(" ");
    if (recentUserText) {
      matchedConditions = retrieveMedicalKnowledge(recentUserText);
      matchedSymptoms = matchEverydaySymptomGuides(recentUserText);
    }
  }

  const matchedMedications = MEDICATION_SAFETY_BASE.filter((med) =>
    med.pattern.test(request.message)
  );

  const evidenceSources = Array.from(
    new Set([
      ...triggeredRedFlags.map((rf) => rf.source),
      ...parsedLabMetrics.map((m) => m.source),
      ...matchedConditions.map((c) => c.evidenceSource),
      ...matchedMedications.map((d) => d.source),
      ...matchedSymptoms.flatMap((s) => s.sources),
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
      explanation: `${cond.summary} Key note: ${cond.keyFacts[0]}`,
    })),
    ...matchedSymptoms.map((sym) => ({
      label: sym.topic,
      status: "info" as const,
      explanation: `${sym.plainExplanation} ${sym.practicalTip}`,
    })),
  ];

  if (keyFindings.length === 0) {
    keyFindings.push({
      label:
        request.mode === "document_reader"
          ? "What We Need to Read Your Report"
          : "What Helps Clarify Your Question",
      status: "info",
      explanation:
        request.mode === "document_reader"
          ? "No standard lab numbers were detected in the text you pasted. Try pasting the exact test name and number (for example, Haemoglobin 11.5 g/dL or Fasting Glucose 95 mg/dL), or upload/scan the report so we can review it clearly."
          : "Because many everyday health questions depend on how long a symptom has lasted, its severity, and your medical history, adding a few extra details (duration, any fever or pain, and current medicines) helps give a much clearer answer.",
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
      ? parsedLabMetrics.length > 0
        ? `Plain-English Breakdown (${parsedLabMetrics.length} Result${parsedLabMetrics.length > 1 ? "s" : ""})`
        : "Medical Report Explanation"
      : matchedMedications.length > 0
        ? `Medication Safety: ${matchedMedications[0].drugName}`
        : matchedConditions.length > 0
          ? matchedConditions[0].topic
          : matchedSymptoms.length > 0
            ? matchedSymptoms[0].topic
            : "Health Guidance & Next Steps";

  // Build a clear, direct, plain-English summary up front so the user understands immediately
  let summary: string;
  if (redFlagDetected) {
    summary =
      "What you described includes warning signs that can signal a medical emergency. Please go to the nearest hospital emergency unit right away, or call emergency services (112 nationwide / 767 in Lagos) immediately rather than waiting.";
  } else if (request.mode === "document_reader" && parsedLabMetrics.length > 0) {
    const attentionCount = parsedLabMetrics.filter(
      (m) => m.status === "attention" || m.status === "urgent"
    ).length;
    summary =
      attentionCount > 0
        ? `In plain terms: out of ${parsedLabMetrics.length} lab value(s) found, ${attentionCount} fall outside typical reference ranges and are worth reviewing with your doctor, while the rest look steady. Each measurement is explained clearly below.`
        : `In plain terms: all ${parsedLabMetrics.length} lab value(s) found sit within typical adult reference ranges. Review the individual explanations below and always confirm against the reference range printed on your lab sheet.`;
  } else if (matchedMedications.length > 0) {
    const med = matchedMedications[0];
    summary = `${med.educationalSummary} Important safety note: ${med.keySafetyNote}`;
  } else if (matchedConditions.length > 0) {
    const cond = matchedConditions[0];
    summary = `${cond.summary} ${cond.keyFacts[0]}`;
  } else if (matchedSymptoms.length > 0) {
    const sym = matchedSymptoms[0];
    summary = `${sym.plainExplanation} ${sym.whenToSeeDoctor}`;
  } else if (request.mode === "document_reader") {
    summary =
      "I could not spot specific numeric lab values in what was entered yet. Paste the exact lines from your report (such as Haemoglobin, Fasting Glucose, Creatinine, or Cholesterol with their numbers) or upload/scan a photo of the page for a clear line-by-line explanation.";
  } else {
    summary =
      "To give you a clearer, more tailored explanation, share a bit more detail — such as what symptom or test result you are looking at, how long it has been going on, and whether you have any other symptoms like fever, pain, or dizziness. In the meantime, the checklist below helps you prepare for a quick check-in with a doctor.";
  }

  const questionsForDoctor = Array.from(
    new Set([
      ...matchedConditions.flatMap((c) => c.questionsForDoctor),
      ...matchedSymptoms.flatMap((s) => s.questions),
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
        ...matchedSymptoms.slice(0, 1).map((s) => s.practicalTip),
        "Book a consultation with a verified clinician via Find Care if symptoms persist or worsen.",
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
        evidenceSources.length >= 3
          ? evidenceSources.slice(0, 5)
          : Array.from(
              new Set([...evidenceSources, ...DEFAULT_MULTI_ORG_SOURCES])
            ).slice(0, 4),
      knowledgeTopicsMatched: matchedConditions.map((c) => c.topic),
      safetyDisclaimer: ELEEHIA_SAFETY_DISCLAIMER,
      provenanceTag: "ai_extracted",
      latencyMs: Date.now() - startedAt,
    },
  };
}
