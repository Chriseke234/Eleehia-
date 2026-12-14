import type { ConsentScope, PatientConsentItem } from "@/types/domain";

/**
 * Client-safe constants & shared types for Patient Privacy & Sharing.
 * Kept separate from server-only Supabase services so client components
 * never import `next/headers`.
 */

export const CONSENT_SCOPE_OPTIONS: Array<{
  value: ConsentScope;
  label: string;
  description: string;
}> = [
  {
    value: "consultations_only",
    label: "Consultations Only",
    description: "Visit summaries and clinical consultation notes",
  },
  {
    value: "lab_results_only",
    label: "Lab & Diagnostic Results",
    description: "Blood tests, pathology, and imaging reports",
  },
  {
    value: "medications_only",
    label: "Medications & Prescriptions",
    description: "Current prescriptions, dosages, and allergies",
  },
  {
    value: "maternal_health",
    label: "Maternal Health",
    description: "Antenatal check-ins and pregnancy care milestones",
  },
  {
    value: "emergency_summary",
    label: "Emergency Summary",
    description: "Blood group, allergies, conditions, and emergency contacts",
  },
  {
    value: "full_phr",
    label: "Full Health Record",
    description: "Complete longitudinal personal health record",
  },
];

export const CONSENT_SCOPE_LABEL_MAP: Record<ConsentScope, string> =
  CONSENT_SCOPE_OPTIONS.reduce(
    (acc, item) => {
      acc[item.value] = item.label;
      return acc;
    },
    {} as Record<ConsentScope, string>
  );

export const GRANTEE_TYPE_OPTIONS: Array<{
  value: PatientConsentItem["granteeType"];
  label: string;
}> = [
  { value: "professional", label: "Doctor / Specialist" },
  { value: "hospital", label: "Hospital / Clinic" },
  { value: "laboratory", label: "Diagnostic Lab" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "caregiver", label: "Family / Caregiver" },
];

export const EXPIRY_PRESET_OPTIONS = [
  { value: "never", label: "Until I revoke it" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
] as const;

export interface DirectoryGranteeOption {
  id: string;
  name: string;
  granteeType: PatientConsentItem["granteeType"];
  subtitle: string;
  kind: "organisation" | "professional";
}

export interface PatientAccessHistoryItem {
  id: string;
  action: string;
  label: string;
  detail: string;
  accessContext: string;
  createdAt: string;
  category: "consent" | "record" | "security" | "clinical";
}
