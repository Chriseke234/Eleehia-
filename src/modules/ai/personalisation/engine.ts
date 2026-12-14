import type {
  ProgressivePatientProfile,
  UpdatePatientProfileInput,
} from "@/modules/health-records/patient-profile";
import type { ProvenanceContextItem } from "@/modules/ai/types";

export type PatientIntent =
  | "symptom_enquiry"
  | "medical_document_interpretation"
  | "medication_enquiry"
  | "hospital_recommendation"
  | "specialist_navigation"
  | "existing_condition_management"
  | "appointment_enquiry"
  | "medical_education";

export interface ProfileUpdateSuggestion {
  id: string;
  label: string;
  description: string;
  patch: Partial<UpdatePatientProfileInput>;
}

export interface PersonalisationPlan {
  intent: PatientIntent;
  contextItems: ProvenanceContextItem[];
  personalisationNotes: string[];
  followUpQuestions: string[];
  profileUpdateSuggestions: ProfileUpdateSuggestion[];
  shouldRecommendFacilities: boolean;
}

/**
 * STEP 1: Understand the patient's intent from their message and mode.
 */
export function classifyPatientIntent(params: {
  message: string;
  mode: "companion" | "document_reader";
  hasAttachment: boolean;
}): PatientIntent {
  const { message, mode, hasAttachment } = params;
  const lower = message.toLowerCase();

  if (mode === "document_reader" || hasAttachment) {
    return "medical_document_interpretation";
  }

  if (
    /\b(hospital|clinic|facility|centre|center|where can i go|near me|find a doctor|recommend a hospital|recommend a clinic)\b/i.test(
      lower
    )
  ) {
    return "hospital_recommendation";
  }

  if (
    /\b(what specialist|which specialist|which doctor|who should i see|type of doctor)\b/i.test(
      lower
    )
  ) {
    return "specialist_navigation";
  }

  if (/\b(appointment|book a visit|schedule a visit|consultation slot)\b/i.test(lower)) {
    return "appointment_enquiry";
  }

  if (
    /\b(medication|medicine|drug|tablet|pill|dose|dosage|side effect|prescription|ibuprofen|paracetamol|lisinopril|amlodipine|metformin|antibiotic|amoxicillin|coartem|artemether)\b/i.test(
      lower
    )
  ) {
    return "medication_enquiry";
  }

  if (
    /\b(lab result|test result|haemoglobin|hemoglobin|glucose|hba1c|creatinine|cholesterol|ldl|egfr|alt|tsh)\b/i.test(
      lower
    )
  ) {
    return "medical_document_interpretation";
  }

  if (
    /\b(symptom|pain|ache|fever|cough|rash|dizzy|nausea|vomit|tired|fatigue|bleeding|swelling|shortness of breath|headache|chills|hurts|feeling)\b/i.test(
      lower
    )
  ) {
    return "symptom_enquiry";
  }

  if (
    /\b(my hypertension|my diabetes|my asthma|my sickle cell|managing my|living with)\b/i.test(
      lower
    )
  ) {
    return "existing_condition_management";
  }

  return "medical_education";
}

/**
 * STEP 2: Retrieve ONLY the patient profile fields clinically relevant to the
 * current intent and message (strict data minimisation; never dumps everything).
 * Never assumes reproductive status or anatomy solely from biological sex.
 */
export function buildSelectiveProfileContext(params: {
  profile: ProgressivePatientProfile | null;
  intent: PatientIntent;
  message: string;
}): {
  contextItems: ProvenanceContextItem[];
  personalisationNotes: string[];
} {
  const { profile, intent, message } = params;
  if (!profile || !profile.aiPersonalisationEnabled) {
    return { contextItems: [], personalisationNotes: [] };
  }

  const contextItems: ProvenanceContextItem[] = [];
  const personalisationNotes: string[] = [];
  const lower = message.toLowerCase();

  // Age is broadly useful for dosing/risk context without exposing DOB
  if (profile.ageYears !== null) {
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Age Group",
      content: `Patient age: ${profile.ageYears} years.`,
    });
  }

  // Relevant anatomy notes only when explicitly provided by the patient
  if (profile.relevantAnatomyNotes) {
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Patient-Provided Clinical Anatomy Note",
      content: profile.relevantAnatomyNotes,
    });
  }

  // Chronic conditions & genotype (relevant to symptoms, meds, docs, condition mgmt)
  if (
    intent !== "appointment_enquiry" &&
    (profile.chronicConditions.length > 0 ||
      (profile.genotype && profile.genotype !== "unknown"))
  ) {
    const parts: string[] = [];
    if (profile.chronicConditions.length > 0) {
      parts.push(`Recorded conditions: ${profile.chronicConditions.join(", ")}`);
      personalisationNotes.push(
        `Takes into account your recorded condition(s): ${profile.chronicConditions.join(", ")}.`
      );
    }
    if (profile.genotype && profile.genotype !== "unknown") {
      parts.push(`Genotype: ${profile.genotype}`);
      if (profile.genotype === "SS" || profile.genotype === "SC") {
        personalisationNotes.push(
          `Includes sickle cell genotype (${profile.genotype}) precautions.`
        );
      }
    }
    if (parts.length > 0) {
      contextItems.push({
        sourceType: "patient_authorised_record",
        label: "Relevant Health Profile",
        content: parts.join(". "),
      });
    }
  }

  // Allergies & active medications (essential for medication & symptom enquiries)
  const needsMedSafety =
    intent === "medication_enquiry" ||
    intent === "symptom_enquiry" ||
    intent === "existing_condition_management" ||
    intent === "medical_document_interpretation";

  if (needsMedSafety && profile.allergies.length > 0) {
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Recorded Allergies",
      content: `Known allergies: ${profile.allergies.join(", ")}.`,
    });
    personalisationNotes.push(
      `Checked against your recorded allergy profile (${profile.allergies.join(", ")}).`
    );
  }

  if (needsMedSafety && profile.currentMedications.length > 0) {
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Current Medications",
      content: `Active medications: ${profile.currentMedications.join(", ")}.`,
    });
    personalisationNotes.push(
      `Considered alongside your current medication(s): ${profile.currentMedications.slice(0, 3).join(", ")}.`
    );
  }

  // Pregnancy & breastfeeding context — ONLY when explicitly recorded, never assumed from sex
  const mentionsReproductive =
    /\b(pregnan|breastfeed|nursing|maternal|antenatal|conceive|trimester|fetus|baby|medication|drug|painkiller|ibuprofen|lisinopril)\b/i.test(
      lower
    );

  if (
    profile.pregnancyStatus === "pregnant" ||
    profile.pregnancyStatus === "trying_to_conceive" ||
    profile.pregnancyStatus === "postpartum"
  ) {
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Reproductive Context",
      content: `Patient-confirmed pregnancy status: ${profile.pregnancyStatus.replace(/_/g, " ")}.`,
    });
    personalisationNotes.push(
      `Includes safety precautions for your recorded status (${profile.pregnancyStatus.replace(/_/g, " ")}).`
    );
  } else if (mentionsReproductive && profile.breastfeedingStatus === "yes") {
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Breastfeeding Context",
      content: "Patient-confirmed status: currently breastfeeding.",
    });
    personalisationNotes.push(
      "Includes medication and care precautions for breastfeeding."
    );
  }

  // Location & budget preferences only for hospital/specialist navigation
  if (
    (intent === "hospital_recommendation" ||
      intent === "specialist_navigation" ||
      intent === "appointment_enquiry") &&
    (profile.preferredCity || profile.preferredState)
  ) {
    const loc = [profile.preferredCity, profile.preferredState]
      .filter(Boolean)
      .join(", ");
    contextItems.push({
      sourceType: "patient_authorised_record",
      label: "Preferred Care Location",
      content: `Preferred area: ${loc}.`,
    });
  }

  return { contextItems, personalisationNotes };
}

/**
 * STEP 3: Identify concise, clinically relevant follow-up questions when
 * important information is missing from BOTH the profile and the message.
 * Never asks for information already present in the profile.
 * Never delays emergencies with unnecessary questions.
 */
export function identifyMissingContextQuestions(params: {
  profile: ProgressivePatientProfile | null;
  intent: PatientIntent;
  message: string;
  isEmergency: boolean;
}): string[] {
  const { profile, intent, message, isEmergency } = params;
  if (isEmergency) return [];

  const lower = message.toLowerCase();
  const questions: string[] = [];

  if (intent === "medication_enquiry") {
    if (!profile || profile.allergies.length === 0) {
      if (!/\b(no allerg|allergic to)\b/i.test(lower)) {
        questions.push(
          "Do you have any known medication allergies we should keep in mind?"
        );
      }
    }
    if (!profile || profile.currentMedications.length === 0) {
      if (!/\b(taking|on |medications?)\b/i.test(lower)) {
        questions.push(
          "Are you currently taking any other regular prescriptions or supplements?"
        );
      }
    }
    if (
      /\b(pregnan|breastfeed|nursing|baby)\b/i.test(lower) &&
      (!profile || profile.pregnancyStatus === "not_specified")
    ) {
      questions.push(
        "Could you confirm whether you are currently pregnant, trying to conceive, or breastfeeding?"
      );
    }
  } else if (intent === "symptom_enquiry") {
    if (
      !/\b(\d+\s*(day|days|week|weeks|month|months|hour|hours)|since|yesterday|today|for a while|weeks|months)\b/i.test(
        lower
      )
    ) {
      questions.push(
        "How long have you had these symptoms, and are they staying steady or getting worse?"
      );
    }
    if (!profile || profile.chronicConditions.length === 0) {
      if (!/\b(diagnosed|history of|i have)\b/i.test(lower)) {
        questions.push(
          "Have you been diagnosed with any ongoing medical condition (such as high blood pressure, asthma, or diabetes)?"
        );
      }
    }
  } else if (
    intent === "hospital_recommendation" ||
    intent === "specialist_navigation"
  ) {
    if (
      (!profile || (!profile.preferredCity && !profile.preferredState)) &&
      !/\b(abia|adamawa|akwa ibom|anambra|bauchi|bayelsa|benue|borno|cross river|delta|ebonyi|edo|ekiti|enugu|fct|abuja|gombe|imo|jigawa|kaduna|kano|katsina|kebbi|kogi|kwara|lagos|nasarawa|niger|ogun|ondo|osun|oyo|plateau|rivers|sokoto|taraba|yobe|zamfara|port harcourt|ibadan|benin|owerri|warri|calabar|uyo|jos|abeokuta|ilorin|onitsha|aba|akure|osogbo|maiduguri|zaria|asaba|lokoja|makurdi|minna|yola|yenagoa|abakaliki|awka|lafia|jalingo|damaturu|gusau|dutse)\b/i.test(
        lower
      )
    ) {
      questions.push(
        "Which city or area would you prefer to visit a verified healthcare facility in?"
      );
    }
    if (intent === "hospital_recommendation" && !/\b(budget|afford|cost|price|fee)\b/i.test(lower)) {
      questions.push(
        "Do you have a preferred consultation budget or specific service (such as lab tests or specialist clinic)?"
      );
    }
  } else if (intent === "existing_condition_management") {
    if (!profile || profile.currentMedications.length === 0) {
      questions.push(
        "Are you currently taking any prescribed medications for this condition?"
      );
    }
  }

  return questions.slice(0, 2);
}

/**
 * Detects newly shared persistent health facts in the user's message and
 * produces opt-in confirmation suggestions so the patient can choose whether
 * to save them to their persistent Health Profile.
 */
export function detectProfileUpdateSuggestions(params: {
  profile: ProgressivePatientProfile | null;
  message: string;
}): ProfileUpdateSuggestion[] {
  const { profile, message } = params;
  const lower = message.toLowerCase();
  const suggestions: ProfileUpdateSuggestion[] = [];

  // Pregnancy confirmation
  if (
    /\b(i am|i'm|currently)\s+(pregnant|expecting)\b/i.test(lower) &&
    profile?.pregnancyStatus !== "pregnant"
  ) {
    suggestions.push({
      id: "suggest-pregnancy",
      label: "Save pregnancy status to your Health Profile",
      description:
        "Helps Eleehia automatically check pregnancy-safe medication and care guidance.",
      patch: { pregnancyStatus: "pregnant" },
    });
  }

  // Breastfeeding confirmation
  if (
    /\b(i am|i'm|currently)\s+(breastfeeding|nursing)\b/i.test(lower) &&
    profile?.breastfeedingStatus !== "yes"
  ) {
    suggestions.push({
      id: "suggest-breastfeeding",
      label: "Save breastfeeding status to your Health Profile",
      description:
        "Ensures medication and symptom guidance accounts for breastfeeding safety.",
      patch: { breastfeedingStatus: "yes" },
    });
  }

  // Common chronic conditions explicitly stated by patient
  const conditionPatterns: Array<{ pattern: RegExp; name: string }> = [
    { pattern: /\b(i have|diagnosed with|living with)\s+(hypertension|high blood pressure)\b/i, name: "Hypertension" },
    { pattern: /\b(i have|diagnosed with|living with)\s+(type\s*[12]\s*)?diabetes\b/i, name: "Diabetes" },
    { pattern: /\b(i have|diagnosed with|living with)\s+asthma\b/i, name: "Asthma" },
    { pattern: /\b(i have|diagnosed with|living with)\s+sickle cell\b/i, name: "Sickle Cell Disease" },
    { pattern: /\b(i have|diagnosed with|living with)\s+(stomach\s+)?ulcer\b/i, name: "Peptic Ulcer Disease" },
  ];

  const existingConditionsLower = (profile?.chronicConditions ?? []).map((c) =>
    c.toLowerCase()
  );

  for (const cond of conditionPatterns) {
    if (
      cond.pattern.test(message) &&
      !existingConditionsLower.some((c) => c.includes(cond.name.toLowerCase()))
    ) {
      const nextList = Array.from(
        new Set([...(profile?.chronicConditions ?? []), cond.name])
      );
      suggestions.push({
        id: `suggest-cond-${cond.name.toLowerCase().replace(/\s+/g, "-")}`,
        label: `Add "${cond.name}" to your Health Profile`,
        description:
          "Keeps future explanations and safety checks tailored to your condition.",
        patch: { chronicConditions: nextList },
      });
    }
  }

  // Allergy explicitly stated by patient
  const allergyMatch = message.match(
    /\b(?:i am|i'm)?\s*allergic to\s+([a-zA-Z][a-zA-Z0-9\s-]{2,32})/i
  );
  if (allergyMatch?.[1]) {
    const substance = allergyMatch[1]
      .replace(/\b(and|or|because|so|but)\b.*$/i, "")
      .trim();
    const existingAllergiesLower = (profile?.allergies ?? []).map((a) =>
      a.toLowerCase()
    );
    if (
      substance.length >= 2 &&
      !existingAllergiesLower.some((a) => a.includes(substance.toLowerCase()))
    ) {
      suggestions.push({
        id: `suggest-allergy-${substance.toLowerCase().replace(/\s+/g, "-")}`,
        label: `Save "${substance}" allergy to your Health Profile`,
        description:
          "Allows Eleehia to flag potential allergy risks in future medication questions.",
        patch: { addAllergy: { substance } },
      });
    }
  }

  return suggestions.slice(0, 2);
}

/**
 * Full personalisation plan for a single patient request.
 */
export function buildPersonalisationPlan(params: {
  message: string;
  mode: "companion" | "document_reader";
  hasAttachment: boolean;
  isEmergency: boolean;
  profile: ProgressivePatientProfile | null;
}): PersonalisationPlan {
  const intent = classifyPatientIntent({
    message: params.message,
    mode: params.mode,
    hasAttachment: params.hasAttachment,
  });

  const { contextItems, personalisationNotes } = buildSelectiveProfileContext({
    profile: params.profile,
    intent,
    message: params.message,
  });

  const followUpQuestions = identifyMissingContextQuestions({
    profile: params.profile,
    intent,
    message: params.message,
    isEmergency: params.isEmergency,
  });

  const profileUpdateSuggestions = params.isEmergency
    ? []
    : detectProfileUpdateSuggestions({
        profile: params.profile,
        message: params.message,
      });

  const shouldRecommendFacilities =
    params.isEmergency ||
    intent === "hospital_recommendation" ||
    intent === "specialist_navigation" ||
    intent === "appointment_enquiry" ||
    /\b(hospital|clinic|specialist|doctor near|where should i go|get tested|laboratory|pharmacy)\b/i.test(
      params.message
    );

  return {
    intent,
    contextItems,
    personalisationNotes,
    followUpQuestions,
    profileUpdateSuggestions,
    shouldRecommendFacilities,
  };
}
