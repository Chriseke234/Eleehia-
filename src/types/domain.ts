/**
 * Core Eleehia Domain & Identity Type Definitions.
 * Shared across server-side domain modules and typed UI components.
 */

export type AppRole =
  | "patient"
  | "caregiver"
  | "healthcare_professional"
  | "hospital_owner"
  | "hospital_admin"
  | "hospital_staff"
  | "laboratory_admin"
  | "laboratory_staff"
  | "pharmacy_admin"
  | "pharmacy_staff"
  | "verification_officer"
  | "platform_admin"
  | "super_admin";

export type AdminPermission =
  | "user_management"
  | "hospital_verification"
  | "doctor_verification"
  | "laboratory_verification"
  | "pharmacy_verification"
  | "subscription_management"
  | "financial_operations"
  | "dispute_management"
  | "platform_analytics"
  | "security_administration"
  | "admin_provisioning";

export type AccountStatus = "active" | "suspended" | "pending_verification";

export type WorkspaceId =
  | "patient"
  | "professional"
  | "hospital"
  | "laboratory"
  | "pharmacy"
  | "admin";

export type RecordProvenance =
  | "patient_submitted"
  | "ai_extracted"
  | "clinician_authored"
  | "institution_verified"
  | "external_imported";

export type VerificationStatus =
  | "pending"
  | "under_review"
  | "verified"
  | "rejected"
  | "suspended";

export type ConsentScope =
  | "full_phr"
  | "consultations_only"
  | "medications_only"
  | "lab_results_only"
  | "maternal_health"
  | "emergency_summary";

export interface AuthenticatedActor {
  userId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  accountStatus?: AccountStatus;
  adminPermissions?: AdminPermission[];
  organisations: Array<{
    organisationId: string;
    organisationName: string;
    role: AppRole;
  }>;
  isDemoSession?: boolean;
}

export interface HealthRecordItem {
  id: string;
  patientId: string;
  category:
    | "allergy"
    | "medical_history"
    | "diagnosis"
    | "consultation"
    | "procedure"
    | "immunisation"
    | "lab_result"
    | "imaging"
    | "prescription"
    | "maternal"
    | "document"
    | "hospital_visit";
  title: string;
  summary: string;
  provenance: RecordProvenance;
  verificationStatus: VerificationStatus;
  sourceInstitution: string | null;
  authorName: string;
  recordedAt: string;
  structuredData?: Record<string, string | number | boolean>;
}

export interface PatientMedication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  instructions: string;
  prescribedBy: string;
  institution: string;
  provenance: RecordProvenance;
  nextReminder: string;
  adherencePercent: number;
  isActive: boolean;
}

export interface PatientAppointment {
  id: string;
  doctorName: string;
  specialty: string;
  hospitalName: string;
  location: string;
  appointmentType: "in_person" | "telehealth" | "follow_up" | "antenatal";
  scheduledStart: string;
  scheduledEnd: string;
  status:
    | "scheduled"
    | "confirmed"
    | "checked_in"
    | "completed"
    | "cancelled"
    | "rescheduled";
  reason: string;
}

export interface PatientConsentItem {
  id: string;
  granteeName: string;
  granteeType: "professional" | "hospital" | "laboratory" | "pharmacy" | "caregiver";
  scope: ConsentScope;
  purpose: string;
  grantedAt: string;
  expiresAt: string | null;
  isActive: boolean;
}

export interface FamilyMemberProfile {
  id: string;
  fullName: string;
  relationship: string;
  ageLabel: string;
  bloodGroup: string;
  genotype: string;
  eleehiaHealthId: string;
  upcomingAppointment?: string;
  canViewRecords: boolean;
  canManageAppointments: boolean;
}

export interface DiscoveryHospital {
  id: string;
  name: string;
  slug: string;
  orgType: "hospital" | "clinic" | "laboratory" | "pharmacy";
  city: string;
  state: string;
  address: string;
  phone: string;
  specialties: string[];
  verified: boolean;
  connectEnabled: boolean;
  imageUrl: string;
  rating: number;
  openHours: string;
}

export interface DiscoveryDoctor {
  id: string;
  fullName: string;
  specialty: string;
  hospitalName: string;
  city: string;
  state: string;
  licenseNumber: string;
  yearsExperience: number;
  consultationFeeNgn: number;
  languages: string[];
  nextAvailableSlot: string;
  verified: boolean;
  imageUrl: string;
}
