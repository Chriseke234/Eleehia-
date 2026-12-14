/**
 * Client-safe 10-Category, 80+ Specialty Practitioner Taxonomy & Role Permission Matrix.
 * Separates Patient Discovery Categories from Clinical Licensing Cadres so
 * permissions and regulatory verification are always driven by licensed scope of practice.
 */

export type PractitionerCategoryId =
  | "medical_doctors"
  | "nursing_midwifery"
  | "dental_care"
  | "pharmacy"
  | "mental_health"
  | "diagnostics"
  | "rehabilitation"
  | "eye_care"
  | "nutrition"
  | "public_health";

export type HealthcareCadreId =
  | "medical_doctor"
  | "dentist"
  | "dental_allied"
  | "registered_nurse"
  | "midwife"
  | "pharmacist"
  | "pharmacy_technician"
  | "medical_lab_scientist"
  | "medical_lab_technician"
  | "physiotherapist"
  | "rehab_therapist"
  | "optometrist"
  | "radiographer"
  | "dietitian"
  | "clinical_psychologist"
  | "community_health_worker"
  | "health_records_officer";

export interface ClinicalRolePermissions {
  canPrescribe: boolean;
  canOrderLabs: boolean;
  canReleaseLabs: boolean;
  canDispense: boolean;
  canChartClinicalNotes: boolean;
}

export interface PractitionerSpecialtyOption {
  value: string;
  label: string;
  category: PractitionerCategoryId;
  cadre: HealthcareCadreId;
  priorityLaunch?: boolean;
}

export interface HealthcareCadreConfig {
  id: HealthcareCadreId;
  label: string;
  regulatoryBody: string;
  regulatoryFullName: string;
  licensePlaceholder: string;
  qualificationPlaceholder: string;
  canPrescribe: boolean;
  permissions: ClinicalRolePermissions;
  defaultWorkspacePath: "/doctor" | "/pharmacy" | "/laboratory";
  scopeSummary: string;
}

export const PRACTITIONER_CATEGORIES: ReadonlyArray<{
  id: PractitionerCategoryId;
  label: string;
  description: string;
}> = [
  {
    id: "medical_doctors",
    label: "Medical Doctors & Specialists",
    description: "GPs, physicians, surgeons, OB/GYN, paediatrics & maternal specialists",
  },
  {
    id: "nursing_midwifery",
    label: "Nursing & Midwifery",
    description: "Registered nurses, nurse practitioners, midwives & specialist nurses",
  },
  {
    id: "dental_care",
    label: "Dental Care",
    description: "General dentists, dental surgeons, hygienists & therapists",
  },
  {
    id: "pharmacy",
    label: "Pharmacy",
    description: "Licensed pharmacists & pharmacy technicians",
  },
  {
    id: "mental_health",
    label: "Mental Health",
    description: "Psychiatrists & clinical psychologists",
  },
  {
    id: "diagnostics",
    label: "Diagnostics & Lab Science",
    description: "Medical laboratory scientists, radiographers, sonographers & pathologists",
  },
  {
    id: "rehabilitation",
    label: "Rehabilitation & Therapy",
    description: "Physiotherapists, occupational, speech, respiratory & orthotic specialists",
  },
  {
    id: "eye_care",
    label: "Eye Care",
    description: "Ophthalmologists & optometrists",
  },
  {
    id: "nutrition",
    label: "Nutrition & Dietetics",
    description: "Registered dietitians, clinical nutritionists & lactation consultants",
  },
  {
    id: "public_health",
    label: "Public Health & Health Records",
    description: "Public health physicians, CHOs, CHEWs, epidemiologists & health records officers",
  },
];

export const HEALTHCARE_CADRES: readonly HealthcareCadreConfig[] = [
  {
    id: "medical_doctor",
    label: "Medical Doctor / Specialist",
    regulatoryBody: "MDCN",
    regulatoryFullName: "Medical and Dental Council of Nigeria",
    licensePlaceholder: "MDCN/R/48291",
    qualificationPlaceholder: "e.g. MBBS, FWACP, FMCP",
    canPrescribe: true,
    permissions: {
      canPrescribe: true,
      canOrderLabs: true,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Full consultations, SOAP notes, lab orders & audited e-prescriptions.",
  },
  {
    id: "dentist",
    label: "Dental Surgeon / Specialist",
    regulatoryBody: "MDCN",
    regulatoryFullName: "Medical and Dental Council of Nigeria",
    licensePlaceholder: "MDCN/D/19402",
    qualificationPlaceholder: "e.g. BDS, FWACS (Dental)",
    canPrescribe: true,
    permissions: {
      canPrescribe: true,
      canOrderLabs: true,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Dental procedures, oral assessments & dental e-prescriptions.",
  },
  {
    id: "dental_allied",
    label: "Dental Hygienist / Therapist / Technologist",
    regulatoryBody: "DTRBN",
    regulatoryFullName: "Dental Therapists / Technologists Registration Board of Nigeria",
    licensePlaceholder: "DTRBN/2024/1184",
    qualificationPlaceholder: "e.g. HND Dental Therapy, B.Sc Dental Tech",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Preventive oral hygiene, dental therapy notes & clinic support.",
  },
  {
    id: "registered_nurse",
    label: "Registered Nurse (RN / NP)",
    regulatoryBody: "NMCN",
    regulatoryFullName: "Nursing and Midwifery Council of Nigeria",
    licensePlaceholder: "NMCN/RN/204819",
    qualificationPlaceholder: "e.g. RN, BNSc, MSc Nursing",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Triage, vitals, nursing care plans, immunisations & ward notes.",
  },
  {
    id: "midwife",
    label: "Registered Midwife (RM)",
    regulatoryBody: "NMCN",
    regulatoryFullName: "Nursing and Midwifery Council of Nigeria",
    licensePlaceholder: "NMCN/RM/118402",
    qualificationPlaceholder: "e.g. RM, RN/RM, BNSc",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Antenatal check-ins, maternal care notes & postnatal follow-ups.",
  },
  {
    id: "pharmacist",
    label: "Pharmacist (B.Pharm / PharmD)",
    regulatoryBody: "PCN",
    regulatoryFullName: "Pharmacists Council of Nigeria",
    licensePlaceholder: "PCN/2024/08412",
    qualificationPlaceholder: "e.g. B.Pharm, PharmD, FPCPharm",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: true,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/pharmacy",
    scopeSummary: "Medication therapy review, prescription verification & audited dispensing.",
  },
  {
    id: "pharmacy_technician",
    label: "Pharmacy Technician",
    regulatoryBody: "PCN",
    regulatoryFullName: "Pharmacists Council of Nigeria",
    licensePlaceholder: "PCN/TECH/04192",
    qualificationPlaceholder: "e.g. Certified Pharmacy Technician",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: true,
      canChartClinicalNotes: false,
    },
    defaultWorkspacePath: "/pharmacy",
    scopeSummary: "Supervised dispensing support & inventory management.",
  },
  {
    id: "medical_lab_scientist",
    label: "Medical Laboratory Scientist",
    regulatoryBody: "MLSCN",
    regulatoryFullName: "Medical Laboratory Science Council of Nigeria",
    licensePlaceholder: "MLSCN/RA/55901",
    qualificationPlaceholder: "e.g. BMLS, AMLSCN, FMLSCN",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: true,
      canDispense: false,
      canChartClinicalNotes: false,
    },
    defaultWorkspacePath: "/laboratory",
    scopeSummary: "Diagnostic sample tracking, verification & authorised lab result release.",
  },
  {
    id: "medical_lab_technician",
    label: "Medical Laboratory Technician",
    regulatoryBody: "MLSCN",
    regulatoryFullName: "Medical Laboratory Science Council of Nigeria",
    licensePlaceholder: "MLSCN/MLT/22810",
    qualificationPlaceholder: "e.g. MLT Diploma",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: false,
    },
    defaultWorkspacePath: "/laboratory",
    scopeSummary: "Sample intake, bench processing & pre-verification laboratory workflow.",
  },
  {
    id: "physiotherapist",
    label: "Physiotherapist",
    regulatoryBody: "MRTB",
    regulatoryFullName: "Medical Rehabilitation Therapists Board of Nigeria",
    licensePlaceholder: "MRTB/PT/09421",
    qualificationPlaceholder: "e.g. BMR.PT, B.PT, DPT",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Mobility assessments, physical rehabilitation plans & progress notes.",
  },
  {
    id: "rehab_therapist",
    label: "Allied Rehabilitation Therapist",
    regulatoryBody: "MRTB",
    regulatoryFullName: "Medical Rehabilitation Therapists Board of Nigeria",
    licensePlaceholder: "MRTB/RT/05218",
    qualificationPlaceholder: "e.g. B.OT, B.SLT, B.Sc Audiology",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Specialty therapy assessments, care plans & rehabilitation notes.",
  },
  {
    id: "optometrist",
    label: "Optometrist (OD)",
    regulatoryBody: "ODORBN",
    regulatoryFullName: "Optometrists and Dispensing Opticians Registration Board of Nigeria",
    licensePlaceholder: "ODORBN/4418",
    qualificationPlaceholder: "e.g. OD, FNCO",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Vision screenings, optical prescriptions, eye-care notes & referrals.",
  },
  {
    id: "radiographer",
    label: "Radiographer / Sonographer",
    regulatoryBody: "RRBN",
    regulatoryFullName: "Radiographers Registration Board of Nigeria",
    licensePlaceholder: "RRBN/31802",
    qualificationPlaceholder: "e.g. B.Rad, MSc Medical Imaging",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: true,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/laboratory",
    scopeSummary: "Diagnostic imaging capture, scan reports & clinical handoffs.",
  },
  {
    id: "dietitian",
    label: "Dietitian / Clinical Nutritionist",
    regulatoryBody: "NCDN",
    regulatoryFullName: "Nutrition & Clinical Dietetics Professional Registry",
    licensePlaceholder: "NCDN/RD/2910",
    qualificationPlaceholder: "e.g. B.Sc Nutrition & Dietetics, RD",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Medical nutrition therapy, lactation support & dietary care plans.",
  },
  {
    id: "clinical_psychologist",
    label: "Clinical Psychologist / Therapist",
    regulatoryBody: "NPA",
    regulatoryFullName: "Nigerian Psychological Association",
    licensePlaceholder: "NPA/CP/1822",
    qualificationPlaceholder: "e.g. MSc / PhD Clinical Psychology",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Confidential psychological assessments & therapy plans (non-prescribing).",
  },
  {
    id: "community_health_worker",
    label: "Community & Public Health Practitioner",
    regulatoryBody: "CHPRBN",
    regulatoryFullName: "Community Health Practitioners Registration Board of Nigeria",
    licensePlaceholder: "CHPRBN/77410",
    qualificationPlaceholder: "e.g. CHO, CHEW, MPH, B.Sc Public Health",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: true,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Primary triage, vitals capture, public health outreach & referrals.",
  },
  {
    id: "health_records_officer",
    label: "Health Information / Records Officer",
    regulatoryBody: "HRORBN",
    regulatoryFullName: "Health Records Officers Registration Board of Nigeria",
    licensePlaceholder: "HRORBN/2024/6102",
    qualificationPlaceholder: "e.g. HND / B.Sc Health Information Management",
    canPrescribe: false,
    permissions: {
      canPrescribe: false,
      canOrderLabs: false,
      canReleaseLabs: false,
      canDispense: false,
      canChartClinicalNotes: false,
    },
    defaultWorkspacePath: "/doctor",
    scopeSummary: "Clinical coding, consent governance & health records administration.",
  },
] as const;

/**
 * Full 80+ Specialty Catalog organized under the 10 Main Categories.
 * Priority launch specialties are tagged so Eleehia can highlight core supply first.
 */
export const PRACTITIONER_SPECIALTIES: readonly PractitionerSpecialtyOption[] = [
  // 1. Medical Doctors & Specialists (incl. Maternal/Reproductive physicians)
  { value: "General Practice (GP)", label: "General Practitioner (GP)", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Family Medicine", label: "Family Medicine Physician", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Internal Medicine", label: "Internal Medicine Physician", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Cardiology", label: "Cardiologist (Heart Specialist)", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Paediatrics", label: "Paediatrician (Children's Health)", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Obstetrics", label: "Obstetrician (Pregnancy & Childbirth)", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Gynaecology", label: "Gynaecologist (Women's Reproductive Health)", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Dermatology", label: "Dermatologist (Skin Specialist)", category: "medical_doctors", cadre: "medical_doctor", priorityLaunch: true },
  { value: "Neurology", label: "Neurologist (Brain & Nervous System)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Neurosurgery", label: "Neurosurgeon", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Oncology", label: "Oncologist (Cancer Specialist)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Endocrinology", label: "Endocrinologist (Hormonal & Metabolic)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Nephrology", label: "Nephrologist (Kidney Specialist)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Urology", label: "Urologist (Urinary & Male Reproductive)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Gastroenterology", label: "Gastroenterologist (Digestive System)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Pulmonology", label: "Pulmonologist (Lung & Respiratory)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Rheumatology", label: "Rheumatologist (Joint & Autoimmune)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Haematology", label: "Haematologist (Blood Disorders)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Infectious Diseases", label: "Infectious Disease Specialist", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Orthopaedic Surgery", label: "Orthopaedic Surgeon (Bones & Joints)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "General Surgery", label: "General Surgeon", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Plastic & Reconstructive Surgery", label: "Plastic & Reconstructive Surgeon", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "ENT (Otolaryngology)", label: "ENT Specialist (Ear, Nose & Throat)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Anaesthesiology", label: "Anaesthesiologist", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Emergency Medicine", label: "Emergency Medicine Physician", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Geriatrics", label: "Geriatrician (Elderly Healthcare)", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Fertility Medicine", label: "Fertility Specialist", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Reproductive Health", label: "Reproductive Health & Family Planning Specialist", category: "medical_doctors", cadre: "medical_doctor" },
  { value: "Neonatology", label: "Neonatologist", category: "medical_doctors", cadre: "medical_doctor" },

  // 2. Nursing & Midwifery
  { value: "Registered Nursing", label: "Registered Nurse (RN)", category: "nursing_midwifery", cadre: "registered_nurse", priorityLaunch: true },
  { value: "Midwifery", label: "Registered Midwife (RM)", category: "nursing_midwifery", cadre: "midwife", priorityLaunch: true },
  { value: "Nurse Practitioner", label: "Nurse Practitioner", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Maternal & Child Health Nursing", label: "Maternal & Child Health Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Community Health Nursing", label: "Community Health Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Paediatric Nursing", label: "Paediatric Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Critical Care Nursing", label: "Critical Care Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Emergency Nursing", label: "Emergency Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Psychiatric Nursing", label: "Psychiatric Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Oncology Nursing", label: "Oncology Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Theatre Nursing", label: "Theatre Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Public Health Nursing", label: "Public Health Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },
  { value: "Neonatal Nursing", label: "Neonatal Nurse", category: "nursing_midwifery", cadre: "registered_nurse" },

  // 3. Dental Care
  { value: "General Dentistry", label: "General Dentist", category: "dental_care", cadre: "dentist", priorityLaunch: true },
  { value: "Orthodontics", label: "Orthodontist", category: "dental_care", cadre: "dentist" },
  { value: "Oral & Maxillofacial Surgery", label: "Oral & Maxillofacial Surgeon", category: "dental_care", cadre: "dentist" },
  { value: "Periodontics", label: "Periodontist", category: "dental_care", cadre: "dentist" },
  { value: "Endodontics", label: "Endodontist", category: "dental_care", cadre: "dentist" },
  { value: "Prosthodontics", label: "Prosthodontist", category: "dental_care", cadre: "dentist" },
  { value: "Paediatric Dentistry", label: "Paediatric Dentist", category: "dental_care", cadre: "dentist" },
  { value: "Dental Hygiene", label: "Dental Hygienist", category: "dental_care", cadre: "dental_allied" },
  { value: "Dental Therapy", label: "Dental Therapist", category: "dental_care", cadre: "dental_allied" },
  { value: "Dental Technology", label: "Dental Technologist", category: "dental_care", cadre: "dental_allied" },

  // 4. Pharmacy
  { value: "Clinical & Community Pharmacy", label: "Pharmacist", category: "pharmacy", cadre: "pharmacist", priorityLaunch: true },
  { value: "Pharmacy Technology", label: "Pharmacy Technician", category: "pharmacy", cadre: "pharmacy_technician" },

  // 5. Mental Health (Psychiatrists = MDCN prescribing; Psychologists = NPA non-prescribing)
  { value: "Psychiatry", label: "Psychiatrist (Medical Doctor)", category: "mental_health", cadre: "medical_doctor" },
  { value: "Clinical Psychology", label: "Clinical Psychologist", category: "mental_health", cadre: "clinical_psychologist" },

  // 6. Diagnostics & Lab Science
  { value: "Medical Laboratory Science", label: "Medical Laboratory Scientist", category: "diagnostics", cadre: "medical_lab_scientist", priorityLaunch: true },
  { value: "Medical Laboratory Technology", label: "Medical Laboratory Technician", category: "diagnostics", cadre: "medical_lab_technician" },
  { value: "Radiology", label: "Radiologist (Medical Doctor)", category: "diagnostics", cadre: "medical_doctor" },
  { value: "Pathology", label: "Pathologist (Medical Doctor)", category: "diagnostics", cadre: "medical_doctor" },
  { value: "Radiography", label: "Radiographer", category: "diagnostics", cadre: "radiographer" },
  { value: "Sonography", label: "Sonographer", category: "diagnostics", cadre: "radiographer" },

  // 7. Rehabilitation & Therapy
  { value: "Physiotherapy", label: "Physiotherapist", category: "rehabilitation", cadre: "physiotherapist" },
  { value: "Occupational Therapy", label: "Occupational Therapist", category: "rehabilitation", cadre: "rehab_therapist" },
  { value: "Speech & Language Therapy", label: "Speech & Language Therapist", category: "rehabilitation", cadre: "rehab_therapist" },
  { value: "Audiology", label: "Audiologist", category: "rehabilitation", cadre: "rehab_therapist" },
  { value: "Respiratory Therapy", label: "Respiratory Therapist", category: "rehabilitation", cadre: "rehab_therapist" },
  { value: "Prosthetics & Orthotics", label: "Prosthetist & Orthotist", category: "rehabilitation", cadre: "rehab_therapist" },
  { value: "Chiropractic Care", label: "Chiropractor", category: "rehabilitation", cadre: "rehab_therapist" },
  { value: "Podiatry", label: "Podiatrist", category: "rehabilitation", cadre: "rehab_therapist" },

  // 8. Eye Care (Ophthalmologists = MDCN prescribing; Optometrists = ODORBN)
  { value: "Ophthalmology", label: "Ophthalmologist (Eye Surgeon / MD)", category: "eye_care", cadre: "medical_doctor" },
  { value: "Optometry", label: "Optometrist", category: "eye_care", cadre: "optometrist" },

  // 9. Nutrition & Dietetics
  { value: "Clinical Dietetics", label: "Dietitian", category: "nutrition", cadre: "dietitian" },
  { value: "Nutrition", label: "Nutritionist", category: "nutrition", cadre: "dietitian" },
  { value: "Lactation Consulting", label: "Lactation Consultant", category: "nutrition", cadre: "dietitian" },

  // 10. Public Health & Health Records
  { value: "Public Health Medicine", label: "Public Health Physician", category: "public_health", cadre: "medical_doctor" },
  { value: "Occupational Health Medicine", label: "Occupational Health Physician", category: "public_health", cadre: "medical_doctor" },
  { value: "Epidemiology", label: "Epidemiologist", category: "public_health", cadre: "community_health_worker" },
  { value: "Community Health Officer", label: "Community Health Officer (CHO)", category: "public_health", cadre: "community_health_worker" },
  { value: "Community Health Extension", label: "Community Health Extension Worker (CHEW)", category: "public_health", cadre: "community_health_worker" },
  { value: "Environmental Health", label: "Environmental Health Officer", category: "public_health", cadre: "community_health_worker" },
  { value: "Health Education", label: "Health Educator", category: "public_health", cadre: "community_health_worker" },
  { value: "Occupational Health & Safety", label: "Occupational Health & Safety Professional", category: "public_health", cadre: "community_health_worker" },
  { value: "Health Information Management", label: "Health Records Officer (HRORBN)", category: "public_health", cadre: "health_records_officer" },
];

export function getSpecialtiesByCategory(
  category: PractitionerCategoryId
): PractitionerSpecialtyOption[] {
  return PRACTITIONER_SPECIALTIES.filter((s) => s.category === category);
}

export function getCadreConfig(cadreId?: string | null): HealthcareCadreConfig {
  return (
    HEALTHCARE_CADRES.find((c) => c.id === cadreId) ?? HEALTHCARE_CADRES[0]
  );
}

export function canCadrePrescribe(cadreId?: string | null): boolean {
  return getCadreConfig(cadreId).canPrescribe;
}

export type FacilityOnboardingType =
  | "hospital"
  | "clinic"
  | "laboratory"
  | "pharmacy";

export const FACILITY_ONBOARDING_TYPES: ReadonlyArray<{
  value: FacilityOnboardingType;
  label: string;
  description: string;
  regulatoryLabel: string;
  registrationPlaceholder: string;
  workspacePath: "/hospital" | "/laboratory" | "/pharmacy";
}> = [
  {
    value: "hospital",
    label: "Hospital",
    description: "Multi-department inpatient & outpatient hospital",
    regulatoryLabel: "HEFAMAA / State MoH Registration Number",
    registrationPlaceholder: "HEFAMAA/2025/004821",
    workspacePath: "/hospital",
  },
  {
    value: "clinic",
    label: "Specialist or Outpatient Clinic",
    description: "Primary care, dental, eye, physiotherapy, or specialty clinic",
    regulatoryLabel: "HEFAMAA / State MoH Registration Number",
    registrationPlaceholder: "MOH/CLINIC/2025/0912",
    workspacePath: "/hospital",
  },
  {
    value: "laboratory",
    label: "Diagnostic Laboratory",
    description: "Pathology, blood tests, microbiology, or imaging centre",
    regulatoryLabel: "MLSCN Facility Accreditation Number",
    registrationPlaceholder: "MLSCN/LAB/2025/1408",
    workspacePath: "/laboratory",
  },
  {
    value: "pharmacy",
    label: "Community or Retail Pharmacy",
    description: "Licensed dispensing pharmacy & medication counseling",
    regulatoryLabel: "PCN Premises Registration Number",
    registrationPlaceholder: "PCN/PREM/2025/3204",
    workspacePath: "/pharmacy",
  },
];

export const FACILITY_STAFF_ROLE_OPTIONS = [
  {
    value: "hospital_staff",
    label: "Clinical / Facility Staff",
    description: "Ward nurses, technicians, health records (HRORBN), front desk",
  },
  {
    value: "hospital_admin",
    label: "Facility Operations Admin",
    description: "Manage departments, schedules & staff rosters",
  },
  {
    value: "laboratory_staff",
    label: "Laboratory Technician / Scientist",
    description: "Process in-house samples & upload diagnostic results",
  },
  {
    value: "pharmacy_staff",
    label: "Pharmacy Technician / Dispenser",
    description: "Verify prescriptions & log medication dispensing",
  },
] as const;
