import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";
import type { BudgetPreference } from "@/modules/health-records/patient-profile";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";

/**
 * Eleehia Modular Hospital & Specialist Recommendation Engine (Phases 5, 6 & 7).
 *
 * Architecture:
 * - Evaluates ONLY verified healthcare facilities from Supabase (never fabricates
 *   hospitals, prices, or availability).
 * - Uses a modular `RecommendationCriterion` scoring pipeline so future
 *   compatibility criteria (such as insurance/HMO matching) can be plugged in
 *   without redesigning the engine — while displaying zero HMO claims today.
 * - For emergency situations, restricts matches strictly to verified
 *   emergency-capable facilities and disables ordinary appointment booking.
 */

export type CareLevel =
  | "self_care_and_primary"
  | "specialist_outpatient"
  | "diagnostic_lab"
  | "pharmacy_guidance"
  | "emergency";

export interface FacilityRecommendation {
  id: string;
  name: string;
  orgType: "hospital" | "clinic" | "laboratory" | "pharmacy";
  verified: boolean;
  city: string;
  state: string;
  address: string;
  relevantSpecialty: string;
  relevantServices: string[];
  consultationPriceLabel: string | null;
  availabilityLabel: string | null;
  emergencyCapableVerified: boolean;
  reason: string;
  viewHref: string;
  bookHref: string | null;
  score: number;
}

export interface FacilityRecommendationResult {
  careLevel: CareLevel;
  recommendedSpecialty: string;
  recommendations: FacilityRecommendation[];
  fallbackNotice: string | null;
  broadenSearchSuggested: boolean;
}

export interface RecommendationQueryContext {
  careLevel: CareLevel;
  recommendedSpecialty: string;
  preferredOrgTypes: Array<"hospital" | "clinic" | "laboratory" | "pharmacy">;
  requiredKeywords: string[];
  preferredCity?: string | null;
  preferredState?: string | null;
  budgetPreference?: BudgetPreference;
  isEmergency?: boolean;
}

/**
 * Modular scoring criterion interface (Phase 7 future-extensibility contract).
 * New criteria (e.g. insurance/HMO compatibility in a future phase) can be
 * appended to the criteria list without changing the matching engine.
 */
export interface RecommendationCriterion {
  id: string;
  evaluate: (
    facility: DiscoveryHospital,
    matchingDoctors: DiscoveryDoctor[],
    ctx: RecommendationQueryContext
  ) => { score: number; reasonFragment?: string; excluded?: boolean };
}

const SPECIALTY_RULES: Array<{
  pattern: RegExp;
  specialty: string;
  careLevel: CareLevel;
  orgTypes: Array<"hospital" | "clinic" | "laboratory" | "pharmacy">;
  keywords: string[];
}> = [
  {
    pattern: /\b(pregnan|antenatal|obstetric|gynaecolog|gynecolog|maternal|trimester|postpartum|pelvic)\b/i,
    specialty: "Obstetrics & Gynaecology (Maternal Care)",
    careLevel: "specialist_outpatient",
    orgTypes: ["hospital", "clinic"],
    keywords: ["maternal", "obstetric", "antenatal", "gynaecology", "maternity", "clinical"],
  },
  {
    pattern: /\b(heart|blood pressure|hypertension|palpitation|cardiac|cholesterol|cardiolog)\b/i,
    specialty: "Cardiology / Internal Medicine",
    careLevel: "specialist_outpatient",
    orgTypes: ["hospital", "clinic"],
    keywords: ["cardiology", "internal", "clinical", "appointments", "specialist"],
  },
  {
    pattern: /\b(diabetes|blood sugar|glucose|hba1c|thyroid|endocrin)\b/i,
    specialty: "Endocrinology / Internal Medicine",
    careLevel: "specialist_outpatient",
    orgTypes: ["hospital", "clinic"],
    keywords: ["endocrinology", "diabetes", "internal", "clinical", "lab"],
  },
  {
    pattern: /\b(sickle cell|anaemia|anemia|haemoglobin|hemoglobin|haematolog|hematolog)\b/i,
    specialty: "Haematology / Internal Medicine",
    careLevel: "specialist_outpatient",
    orgTypes: ["hospital", "clinic"],
    keywords: ["haematology", "hematology", "clinical", "lab", "hospital"],
  },
  {
    pattern: /\b(child|baby|infant|paediatric|pediatric|toddler|immunisation|vaccine)\b/i,
    specialty: "Paediatrics",
    careLevel: "specialist_outpatient",
    orgTypes: ["hospital", "clinic"],
    keywords: ["paediatric", "pediatric", "child", "clinical", "appointments"],
  },
  {
    pattern: /\b(skin|rash|eczema|acne|dermatolog|hives|itching)\b/i,
    specialty: "Dermatology / General Practice",
    careLevel: "specialist_outpatient",
    orgTypes: ["clinic", "hospital"],
    keywords: ["dermatology", "skin", "clinical", "appointments"],
  },
  {
    pattern: /\b(kidney|creatinine|egfr|renal|urinary|uti|nephrolog)\b/i,
    specialty: "Nephrology / Internal Medicine",
    careLevel: "specialist_outpatient",
    orgTypes: ["hospital", "clinic"],
    keywords: ["nephrology", "renal", "clinical", "lab"],
  },
  {
    pattern: /\b(lab test|blood test|malaria rdt|widal|scan|x-ray|ultrasound|mri|diagnostic)\b/i,
    specialty: "Diagnostic Laboratory & Imaging",
    careLevel: "diagnostic_lab",
    orgTypes: ["laboratory", "hospital"],
    keywords: ["lab", "test", "diagnostic", "sample", "digital results"],
  },
  {
    pattern: /\b(pharmacy|refill|dispense|pharmacist|drug interaction)\b/i,
    specialty: "Licensed Community Pharmacy",
    careLevel: "pharmacy_guidance",
    orgTypes: ["pharmacy"],
    keywords: ["pharmacy", "rx", "dispensing", "inventory"],
  },
];

/**
 * Infers the appropriate specialty, level of care, and facility capabilities
 * from the patient's message and urgency level.
 */
export function inferCareRecommendationNeed(params: {
  message: string;
  isEmergency: boolean;
  preferredCity?: string | null;
  preferredState?: string | null;
  budgetPreference?: BudgetPreference;
}): RecommendationQueryContext {
  const { message, isEmergency, preferredCity, preferredState, budgetPreference } =
    params;

  if (isEmergency) {
    return {
      careLevel: "emergency",
      recommendedSpecialty: "Emergency Medicine / 24-Hour Emergency Unit",
      preferredOrgTypes: ["hospital"],
      requiredKeywords: ["emergency", "trauma", "icu", "urgent"],
      preferredCity,
      preferredState,
      budgetPreference,
      isEmergency: true,
    };
  }

  for (const rule of SPECIALTY_RULES) {
    if (rule.pattern.test(message)) {
      return {
        careLevel: rule.careLevel,
        recommendedSpecialty: rule.specialty,
        preferredOrgTypes: rule.orgTypes,
        requiredKeywords: rule.keywords,
        preferredCity,
        preferredState,
        budgetPreference,
        isEmergency: false,
      };
    }
  }

  return {
    careLevel: "self_care_and_primary",
    recommendedSpecialty: "General Practice / Family Medicine",
    preferredOrgTypes: ["hospital", "clinic"],
    requiredKeywords: ["clinical", "appointments", "general"],
    preferredCity,
    preferredState,
    budgetPreference,
    isEmergency: false,
  };
}

/**
 * Default modular criteria (Phase 5 & Phase 7):
 * 1. Verification & emergency capability
 * 2. Medical suitability (org type, services, verified specialists)
 * 3. Location accessibility (explicitly saved city/state only)
 * 4. Affordability (published fees only — never invented)
 */
export const DEFAULT_RECOMMENDATION_CRITERIA: RecommendationCriterion[] = [
  {
    id: "verification_and_emergency",
    evaluate(facility, _doctors, ctx) {
      if (!facility.verified) {
        return { score: 0, excluded: true };
      }
      if (ctx.isEmergency) {
        const hasVerifiedEmergency = facility.specialties.some((s) =>
          /emergency|trauma|icu|24.?7/i.test(s)
        );
        if (!hasVerifiedEmergency) {
          return { score: 0, excluded: true };
        }
        return {
          score: 40,
          reasonFragment: "verified emergency care capability",
        };
      }
      return { score: 20, reasonFragment: "verified on Eleehia" };
    },
  },
  {
    id: "medical_suitability",
    evaluate(facility, doctors, ctx) {
      if (!ctx.preferredOrgTypes.includes(facility.orgType)) {
        return { score: 0, excluded: true };
      }

      const lowerServices = facility.specialties.map((s) => s.toLowerCase());
      const serviceMatches = ctx.requiredKeywords.filter((kw) =>
        lowerServices.some((s) => s.includes(kw))
      );

      const specialistMatches = doctors.filter((d) =>
        ctx.requiredKeywords.some((kw) =>
          d.specialty.toLowerCase().includes(kw)
        )
      );

      if (serviceMatches.length === 0 && specialistMatches.length === 0) {
        // Still allow verified general hospitals/clinics for general primary care
        if (ctx.careLevel === "self_care_and_primary") {
          return {
            score: 15,
            reasonFragment: "offers general outpatient clinical care",
          };
        }
        return { score: 5 };
      }

      const score = 25 + serviceMatches.length * 8 + specialistMatches.length * 10;
      const reasonFragment =
        specialistMatches.length > 0
          ? `offers ${ctx.recommendedSpecialty} services with verified clinicians`
          : `provides verified services aligned with ${ctx.recommendedSpecialty}`;

      return { score, reasonFragment };
    },
  },
  {
    id: "location_accessibility",
    evaluate(facility, _doctors, ctx) {
      const city = ctx.preferredCity?.trim().toLowerCase();
      const state = ctx.preferredState?.trim().toLowerCase();
      if (!city && !state) return { score: 0 };

      const facCity = facility.city.toLowerCase();
      const facState = facility.state.toLowerCase();

      if (city && facCity.includes(city)) {
        return {
          score: 25,
          reasonFragment: `located in your preferred area (${facility.city})`,
        };
      }
      if (state && (facState.includes(state) || facCity.includes(state))) {
        return {
          score: 15,
          reasonFragment: `located in ${facility.state}`,
        };
      }
      return { score: 0 };
    },
  },
  {
    id: "affordability",
    evaluate(_facility, doctors, ctx) {
      if (!ctx.budgetPreference || ctx.budgetPreference === "any") {
        return { score: 0 };
      }
      const publishedFees = doctors
        .map((d) => d.consultationFeeNgn)
        .filter((f) => typeof f === "number" && f > 0);
      if (publishedFees.length === 0) return { score: 0 };

      const minFee = Math.min(...publishedFees);
      if (ctx.budgetPreference === "budget_friendly" && minFee <= 15000) {
        return {
          score: 12,
          reasonFragment: "has lower-cost published consultation fees",
        };
      }
      if (ctx.budgetPreference === "mid_range" && minFee <= 35000) {
        return { score: 8 };
      }
      return { score: 0 };
    },
  },
];

/**
 * Matches and ranks verified healthcare facilities from Supabase using the
 * modular criteria pipeline. Never invents facilities, fees, or availability.
 */
export async function recommendVerifiedFacilities(params: {
  message: string;
  isEmergency: boolean;
  preferredCity?: string | null;
  preferredState?: string | null;
  budgetPreference?: BudgetPreference;
  criteria?: RecommendationCriterion[];
  catalogOverride?: {
    institutions: DiscoveryHospital[];
    doctors: DiscoveryDoctor[];
  };
}): Promise<FacilityRecommendationResult> {
  const ctx = inferCareRecommendationNeed({
    message: params.message,
    isEmergency: params.isEmergency,
    preferredCity: params.preferredCity,
    preferredState: params.preferredState,
    budgetPreference: params.budgetPreference,
  });

  const catalog = params.catalogOverride ?? (await getLiveDiscoveryCatalog());
  const criteria = params.criteria ?? DEFAULT_RECOMMENDATION_CRITERIA;

  const ranked: FacilityRecommendation[] = [];

  for (const facility of catalog.institutions) {
    const facilityDoctors = catalog.doctors.filter(
      (d) =>
        d.verified &&
        d.hospitalName.toLowerCase() === facility.name.toLowerCase()
    );

    let totalScore = 0;
    let excluded = false;
    const reasons: string[] = [];

    for (const criterion of criteria) {
      const verdict = criterion.evaluate(facility, facilityDoctors, ctx);
      if (verdict.excluded) {
        excluded = true;
        break;
      }
      totalScore += verdict.score;
      if (verdict.reasonFragment) {
        reasons.push(verdict.reasonFragment);
      }
    }

    if (excluded || totalScore < 25) continue;

    const publishedFees = facilityDoctors
      .map((d) => d.consultationFeeNgn)
      .filter((f) => typeof f === "number" && f > 0);
    const consultationPriceLabel =
      publishedFees.length > 0
        ? `From NGN ${Math.min(...publishedFees).toLocaleString("en-NG")}`
        : null;

    const emergencyCapableVerified = facility.specialties.some((s) =>
      /emergency|trauma|icu|24.?7/i.test(s)
    );

    const hasVerifiedBooking =
      !ctx.isEmergency &&
      facility.specialties.some((s) => /appointment/i.test(s));

    const cleanReason =
      reasons.length > 0
        ? `Recommended because this facility is ${reasons.join(", ")}.`
        : `Verified facility matching ${ctx.recommendedSpecialty}.`;

    ranked.push({
      id: facility.id,
      name: facility.name,
      orgType: facility.orgType,
      verified: facility.verified,
      city: facility.city,
      state: facility.state,
      address: facility.address,
      relevantSpecialty: ctx.recommendedSpecialty,
      relevantServices: facility.specialties.slice(0, 4),
      consultationPriceLabel,
      availabilityLabel: hasVerifiedBooking
        ? "Online appointment booking supported"
        : null,
      emergencyCapableVerified,
      reason: cleanReason,
      viewHref: `/discover?q=${encodeURIComponent(facility.name)}`,
      bookHref: hasVerifiedBooking ? "/patient/appointments" : null,
      score: totalScore,
    });
  }

  ranked.sort((a, b) => b.score - a.score);
  const topRecommendations = ranked.slice(0, 3);

  if (topRecommendations.length === 0) {
    const locationNote =
      ctx.preferredCity || ctx.preferredState
        ? ` in ${ctx.preferredCity || ctx.preferredState}`
        : "";
    const fallbackNotice = ctx.isEmergency
      ? `No verified 24-hour emergency unit is currently listed in Eleehia's directory${locationNote}. Please go to the nearest hospital emergency department immediately or call 112 (or 767 in Lagos).`
      : `We could not find a verified facility matching ${ctx.recommendedSpecialty}${locationNote} in Eleehia's directory right now. We recommend consulting a qualified ${ctx.recommendedSpecialty} specialist — you can also broaden your search across all cities in Find Care.`;

    return {
      careLevel: ctx.careLevel,
      recommendedSpecialty: ctx.recommendedSpecialty,
      recommendations: [],
      fallbackNotice,
      broadenSearchSuggested: !ctx.isEmergency,
    };
  }

  return {
    careLevel: ctx.careLevel,
    recommendedSpecialty: ctx.recommendedSpecialty,
    recommendations: topRecommendations,
    fallbackNotice: null,
    broadenSearchSuggested: false,
  };
}
