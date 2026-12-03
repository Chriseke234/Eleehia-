import { z } from "zod";
import type {
  FamilyMemberProfile,
  HealthRecordItem,
  PatientAppointment,
  PatientConsentItem,
  PatientMedication,
} from "@/types/domain";

/**
 * Patient & Personal Health Records (PHR) Domain Module.
 * Architecture Spec Section 8:
 * - Retains record provenance (patient_submitted, ai_extracted, clinician_authored,
 *   institution_verified, external_imported).
 * - Enforces Zod validation on all mutations.
 */

export const createSelfRecordSchema = z.object({
  category: z.enum([
    "allergy",
    "medical_history",
    "immunisation",
    "document",
    "maternal",
  ]),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  summary: z.string().trim().min(10, "Please provide a clear summary").max(1200),
  recordedAt: z.string().optional(),
});

export const createAppointmentSchema = z.object({
  doctorId: z.string().min(1),
  doctorName: z.string().min(2),
  specialty: z.string().min(2),
  hospitalName: z.string().min(2),
  appointmentType: z.enum(["in_person", "telehealth", "follow_up", "antenatal"]),
  scheduledStart: z.string().min(10),
  reason: z.string().trim().min(5, "Please describe the reason for your visit").max(400),
});

export interface PatientSnapshot {
  patientProfile: {
    id: string;
    eleehiaHealthId: string;
    fullName: string;
    bloodGroup: string;
    genotype: string;
    city: string;
    state: string;
    emergencyContact: string;
  };
  records: HealthRecordItem[];
  medications: PatientMedication[];
  appointments: PatientAppointment[];
  consents: PatientConsentItem[];
  familyMembers: FamilyMemberProfile[];
  maternalProfile: {
    active: boolean;
    gestationalWeeks: number;
    estimatedDueDate: string;
    riskLevel: "routine" | "elevated" | "high";
    primaryHospital: string;
    primaryClinician: string;
    nextAntenatalVisit: string;
    completedMilestones: string[];
    upcomingChecks: string[];
  };
  documents: Array<{
    id: string;
    title: string;
    documentType: string;
    sourceInstitution: string;
    uploadedAt: string;
    fileSizeLabel: string;
    provenance: HealthRecordItem["provenance"];
    aiSummaryAvailable: boolean;
    rawSampleText: string;
  }>;
}

export function getPatientSnapshot(): PatientSnapshot {
  return {
    patientProfile: {
      id: "pat-001",
      eleehiaHealthId: "ELH-NG-849201",
      fullName: "Amara Okafor",
      bloodGroup: "O+",
      genotype: "AA",
      city: "Lekki",
      state: "Lagos",
      emergencyContact: "Chinedu Okafor (Spouse) — +234 803 555 0194",
    },
    records: [
      {
        id: "rec-001",
        patientId: "pat-001",
        category: "lab_result",
        title: "Full Blood Count & Fasting Lipid Profile",
        summary:
          "Haemoglobin 12.6 g/dL (within reference range). Fasting glucose 92 mg/dL (normal). LDL cholesterol mildly elevated at 134 mg/dL; lifestyle review recommended.",
        provenance: "institution_verified",
        verificationStatus: "verified",
        sourceInstitution: "Clina-Lancet Diagnostics Ikeja",
        authorName: "MLS. Funke Balogun (MLSCN)",
        recordedAt: "2026-11-24T09:15:00Z",
        structuredData: {
          "Haemoglobin": "12.6 g/dL",
          "Fasting Glucose": "92 mg/dL",
          "LDL Cholesterol": "134 mg/dL",
          "Malaria RDT": "Negative",
        },
      },
      {
        id: "rec-002",
        patientId: "pat-001",
        category: "consultation",
        title: "Cardiology & Blood Pressure Follow-Up",
        summary:
          "BP 126/80 mmHg. Well controlled on current regimen. Continue daily home monitoring and follow up in 6 weeks.",
        provenance: "clinician_authored",
        verificationStatus: "verified",
        sourceInstitution: "Lagoon Crest Specialist Hospital",
        authorName: "Dr. Chidi Nwosu",
        recordedAt: "2026-11-18T11:30:00Z",
      },
      {
        id: "rec-003",
        patientId: "pat-001",
        category: "allergy",
        title: "Penicillin (Amoxicillin) Sensitivity",
        summary:
          "Reported generalised itchy rash after oral amoxicillin in 2023. Avoid beta-lactam penicillins unless reviewed by specialist.",
        provenance: "patient_submitted",
        verificationStatus: "pending",
        sourceInstitution: null,
        authorName: "Amara Okafor (Self-reported)",
        recordedAt: "2026-10-04T14:00:00Z",
      },
      {
        id: "rec-004",
        patientId: "pat-001",
        category: "immunisation",
        title: "Yellow Fever & Tetanus Toxoid Booster",
        summary:
          "Completed Yellow Fever international certificate update and routine adult tetanus booster.",
        provenance: "institution_verified",
        verificationStatus: "verified",
        sourceInstitution: "Lagoon Crest Specialist Hospital",
        authorName: "RN. Grace Eze",
        recordedAt: "2026-08-12T10:00:00Z",
      },
    ],
    medications: [
      {
        id: "med-001",
        name: "Amlodipine 5mg",
        dosage: "5 mg tablet",
        frequency: "Once daily (Morning)",
        route: "Oral",
        instructions: "Take at the same time every morning with water.",
        prescribedBy: "Dr. Chidi Nwosu",
        institution: "Lagoon Crest Specialist Hospital",
        provenance: "clinician_authored",
        nextReminder: "Tomorrow, 08:00 AM",
        adherencePercent: 94,
        isActive: true,
      },
      {
        id: "med-002",
        name: "Folic Acid 5mg + Iron Complex",
        dosage: "1 capsule",
        frequency: "Once daily after lunch",
        route: "Oral",
        instructions: "Take after meals to minimise stomach discomfort.",
        prescribedBy: "Dr. Aisha Bello-Garba",
        institution: "Zankli Federal Medical Annex",
        provenance: "clinician_authored",
        nextReminder: "Today, 02:00 PM",
        adherencePercent: 89,
        isActive: true,
      },
    ],
    appointments: [
      {
        id: "apt-001",
        doctorName: "Dr. Chidi Nwosu",
        specialty: "Internal Medicine & Cardiology",
        hospitalName: "Lagoon Crest Specialist Hospital",
        location: "Lekki Phase 1, Lagos",
        appointmentType: "follow_up",
        scheduledStart: "2026-12-08T10:00:00+01:00",
        scheduledEnd: "2026-12-08T10:30:00+01:00",
        status: "confirmed",
        reason: "Blood pressure & lipid profile review",
      },
      {
        id: "apt-002",
        doctorName: "Dr. Aisha Bello-Garba",
        specialty: "Obstetrics & Gynaecology",
        hospitalName: "Zankli Federal Medical Annex",
        location: "Telehealth Video Consultation",
        appointmentType: "antenatal",
        scheduledStart: "2026-12-14T11:30:00+01:00",
        scheduledEnd: "2026-12-14T12:00:00+01:00",
        status: "scheduled",
        reason: "24-week antenatal check-in & anomaly scan review",
      },
    ],
    consents: [
      {
        id: "con-001",
        granteeName: "Dr. Chidi Nwosu",
        granteeType: "professional",
        scope: "full_phr",
        purpose: "Ongoing cardiology & blood pressure management",
        grantedAt: "2026-09-10T09:00:00Z",
        expiresAt: "2027-03-10T09:00:00Z",
        isActive: true,
      },
      {
        id: "con-002",
        granteeName: "Clina-Lancet Diagnostics Ikeja",
        granteeType: "laboratory",
        scope: "lab_results_only",
        purpose: "Deliver verified diagnostic lab results into Eleehia PHR",
        grantedAt: "2026-11-20T08:30:00Z",
        expiresAt: null,
        isActive: true,
      },
      {
        id: "con-003",
        granteeName: "MedPlus Community Pharmacy Yaba",
        granteeType: "pharmacy",
        scope: "medications_only",
        purpose: "Verify active prescriptions for monthly dispensing",
        grantedAt: "2026-11-01T12:00:00Z",
        expiresAt: "2027-01-31T12:00:00Z",
        isActive: true,
      },
    ],
    familyMembers: [
      {
        id: "fam-001",
        fullName: "Kamsi Okafor",
        relationship: "Daughter (Dependant)",
        ageLabel: "6 years",
        bloodGroup: "O+",
        genotype: "AA",
        eleehiaHealthId: "ELH-NG-849208",
        upcomingAppointment: "Paediatric dental & vision check — Dec 19",
        canViewRecords: true,
        canManageAppointments: true,
      },
      {
        id: "fam-002",
        fullName: "Chief Nnamdi Okafor",
        relationship: "Father (Caregiver Access)",
        ageLabel: "68 years",
        bloodGroup: "A+",
        genotype: "AS",
        eleehiaHealthId: "ELH-NG-712044",
        upcomingAppointment: "HbA1c quarterly review — Dec 22",
        canViewRecords: true,
        canManageAppointments: true,
      },
    ],
    maternalProfile: {
      active: true,
      gestationalWeeks: 24,
      estimatedDueDate: "2027-03-26",
      riskLevel: "routine",
      primaryHospital: "Zankli Federal Medical Annex",
      primaryClinician: "Dr. Aisha Bello-Garba",
      nextAntenatalVisit: "2026-12-14T11:30:00+01:00",
      completedMilestones: [
        "Booking bloods & genotype confirmation",
        "First-trimester dating scan (12 weeks)",
        "Second-trimester anomaly scan (20 weeks)",
      ],
      upcomingChecks: [
        "Oral Glucose Tolerance Test (24–28 weeks)",
        "Tetanus-Diphtheria antenatal booster",
        "Third-trimester growth scan (32 weeks)",
      ],
    },
    documents: [
      {
        id: "doc-rec-001",
        title: "Clina-Lancet Full Blood Count & Lipid Panel.pdf",
        documentType: "Lab Report",
        sourceInstitution: "Clina-Lancet Diagnostics Ikeja",
        uploadedAt: "2026-11-24T09:20:00Z",
        fileSizeLabel: "420 KB",
        provenance: "institution_verified",
        aiSummaryAvailable: true,
        rawSampleText:
          "Haemoglobin: 12.6 g/dL (Ref: 11.5 - 15.5)\nFasting Blood Glucose: 92 mg/dL (Ref: 70 - 99)\nHbA1c: 5.4% (Ref: < 5.7%)\nLDL Cholesterol: 134 mg/dL (Ref: < 100 optimal)\nBlood Pressure: 126/80 mmHg\nMalaria RDT: Negative",
      },
      {
        id: "doc-rec-002",
        title: "Lagoon Crest Cardiology Prescription_Nov2026.pdf",
        documentType: "Prescription",
        sourceInstitution: "Lagoon Crest Specialist Hospital",
        uploadedAt: "2026-11-18T12:05:00Z",
        fileSizeLabel: "185 KB",
        provenance: "clinician_authored",
        aiSummaryAvailable: true,
        rawSampleText:
          "Rx: Amlodipine 5mg OD x 60 days. Take once daily in the morning. Review BP log at next visit.",
      },
    ],
  };
}
