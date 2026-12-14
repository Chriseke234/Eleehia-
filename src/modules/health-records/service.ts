import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AuthenticatedActor,
  FamilyMemberProfile,
  HealthRecordItem,
  PatientAppointment,
  PatientConsentItem,
  PatientMedication,
  RecordProvenance,
  VerificationStatus,
} from "@/types/domain";

/**
 * Live Patient & Personal Health Records (PHR) Module backed by Supabase.
 * Zero fictional patient records — queries only the authenticated user's
 * live PostgreSQL rows protected by Row-Level Security.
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
    nextAntenatalVisit: string | null;
    completedMilestones: string[];
    upcomingChecks: string[];
  } | null;
  documents: Array<{
    id: string;
    title: string;
    documentType: string;
    mimeType?: string;
    sourceInstitution: string;
    uploadedAt: string;
    fileSizeLabel: string;
    provenance: HealthRecordItem["provenance"];
    aiSummaryAvailable: boolean;
    rawSampleText: string;
  }>;
}

export async function getPatientSnapshot(
  actor: AuthenticatedActor
): Promise<PatientSnapshot> {
  const fallbackProfile = {
    id: actor.userId,
    eleehiaHealthId: "Pending setup",
    fullName: actor.fullName,
    bloodGroup: "Not set",
    genotype: "Not set",
    city: "",
    state: "",
    emergencyContact: "Not set",
  };

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      patientProfile: fallbackProfile,
      records: [],
      medications: [],
      appointments: [],
      consents: [],
      familyMembers: [],
      maternalProfile: null,
      documents: [],
    };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("*")
    .eq("user_id", actor.userId)
    .maybeSingle();

  if (!patientRow) {
    return {
      patientProfile: fallbackProfile,
      records: [],
      medications: [],
      appointments: [],
      consents: [],
      familyMembers: [],
      maternalProfile: null,
      documents: [],
    };
  }

  const patientId = patientRow.id as string;

  const [
    { data: recordRows },
    { data: medRows },
    { data: aptRows },
    { data: consentRows },
    { data: caregiverRows },
    { data: maternalRow },
    { data: docRows },
  ] = await Promise.all([
    supabase
      .from("health_records")
      .select("*")
      .eq("patient_id", patientId)
      .order("recorded_at", { ascending: false })
      .limit(50),
    supabase
      .from("medications")
      .select("*")
      .eq("patient_id", patientId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("appointments")
      .select("*")
      .eq("patient_id", patientId)
      .order("scheduled_start", { ascending: true })
      .limit(50),
    supabase
      .from("patient_consents")
      .select("*")
      .eq("patient_id", patientId)
      .order("granted_at", { ascending: false })
      .limit(25),
    supabase
      .from("caregiver_relationships")
      .select("*, patients(full_name, blood_group, genotype, eleehia_health_id)")
      .eq("caregiver_user_id", actor.userId)
      .is("revoked_at", null)
      .limit(25),
    supabase
      .from("maternal_profiles")
      .select("*")
      .eq("patient_id", patientId)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("medical_documents")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const records: HealthRecordItem[] = (recordRows ?? []).map((r) => ({
    id: r.id as string,
    patientId,
    category: r.category as HealthRecordItem["category"],
    title: r.title as string,
    summary: r.summary as string,
    provenance: r.provenance as RecordProvenance,
    verificationStatus: r.verification_status as VerificationStatus,
    sourceInstitution: null,
    authorName:
      r.provenance === "patient_submitted"
        ? `${actor.fullName} (Added by you)`
        : "Verified Care Team",
    recordedAt: r.recorded_at as string,
    structuredData: (r.structured_data as Record<string, string | number | boolean>) ?? undefined,
  }));

  const medications: PatientMedication[] = (medRows ?? []).map((m) => ({
    id: m.id as string,
    name: m.name as string,
    dosage: m.dosage as string,
    frequency: m.frequency as string,
    route: (m.route as string) || "Oral",
    instructions: (m.instructions as string) || "Follow your prescription instructions.",
    prescribedBy: "Your Doctor",
    institution: "Eleehia Care",
    provenance: (m.provenance as RecordProvenance) || "clinician_authored",
    nextReminder: "Daily schedule",
    adherencePercent: 100,
    isActive: Boolean(m.is_active),
  }));

  const appointments: PatientAppointment[] = (aptRows ?? []).map((a) => ({
    id: a.id as string,
    doctorName: "Assigned Clinician",
    specialty: "Consultation",
    hospitalName: "Verified Facility",
    location: a.appointment_type === "telehealth" ? "Video Visit" : "In-Person Visit",
    appointmentType: a.appointment_type as PatientAppointment["appointmentType"],
    scheduledStart: a.scheduled_start as string,
    scheduledEnd: a.scheduled_end as string,
    status: a.status as PatientAppointment["status"],
    reason: a.reason as string,
  }));

  const consents: PatientConsentItem[] = (consentRows ?? []).map((c) => {
    const expiresAt = (c.expires_at as string | null) ?? null;
    const isExpired =
      expiresAt !== null && Number.isFinite(Date.parse(expiresAt))
        ? Date.parse(expiresAt) < Date.now()
        : false;
    return {
      id: c.id as string,
      granteeName:
        (typeof c.grantee_name === "string" && c.grantee_name.trim()) ||
        (c.purpose as string),
      granteeType:
        (c.grantee_type as PatientConsentItem["granteeType"] | null) ??
        (c.grantee_organisation_id ? "hospital" : "professional"),
      scope: c.scope as PatientConsentItem["scope"],
      purpose: c.purpose as string,
      grantedAt: c.granted_at as string,
      expiresAt,
      isActive: !c.revoked_at && !isExpired,
    };
  });

  const familyMembers: FamilyMemberProfile[] = (caregiverRows ?? []).map((f) => {
    const pRel = f.patients as
      | { full_name?: string; blood_group?: string; genotype?: string; eleehia_health_id?: string }
      | Array<{ full_name?: string; blood_group?: string; genotype?: string; eleehia_health_id?: string }>
      | null;
    const pat = Array.isArray(pRel) ? pRel[0] : pRel;
    return {
      id: f.id as string,
      fullName: pat?.full_name || "Family Member",
      relationship: f.relationship as string,
      ageLabel: "Linked profile",
      bloodGroup: pat?.blood_group || "Not set",
      genotype: pat?.genotype || "Not set",
      eleehiaHealthId: pat?.eleehia_health_id || "Linked",
      canViewRecords: Boolean(f.can_view_records),
      canManageAppointments: Boolean(f.can_manage_appointments),
    };
  });

  const documents = (docRows ?? []).map((d) => ({
    id: d.id as string,
    title: d.title as string,
    documentType: (d.document_type as string).replace(/_/g, " "),
    mimeType: (d.mime_type as string) || undefined,
    sourceInstitution: "Uploaded to Eleehia",
    uploadedAt: d.created_at as string,
    fileSizeLabel: `${Math.max(1, Math.round(Number(d.file_size_bytes || 0) / 1024))} KB`,
    provenance: (d.provenance as RecordProvenance) || "patient_submitted",
    aiSummaryAvailable: Boolean(d.ai_summary),
    rawSampleText: (d.ai_summary as string) || "",
  }));

  return {
    patientProfile: {
      id: patientId,
      eleehiaHealthId: (patientRow.eleehia_health_id as string) || "Pending",
      fullName: (patientRow.full_name as string) || actor.fullName,
      bloodGroup: (patientRow.blood_group as string) || "Not set",
      genotype: (patientRow.genotype as string) || "Not set",
      city: (patientRow.city as string) || "",
      state: (patientRow.state as string) || "",
      emergencyContact: patientRow.emergency_contact_name
        ? `${patientRow.emergency_contact_name} — ${patientRow.emergency_contact_phone ?? ""}`
        : "Not set",
    },
    records,
    medications,
    appointments,
    consents,
    familyMembers,
    maternalProfile: maternalRow
      ? {
          active: true,
          gestationalWeeks: (maternalRow.gestational_weeks as number) || 0,
          estimatedDueDate: (maternalRow.estimated_due_date as string) || "",
          riskLevel: (maternalRow.risk_level as "routine" | "elevated" | "high") || "routine",
          primaryHospital: "Your Antenatal Clinic",
          primaryClinician: "Your Obstetrician",
          nextAntenatalVisit: (maternalRow.next_antenatal_visit as string | null) ?? null,
          completedMilestones: [],
          upcomingChecks: [],
        }
      : null,
    documents,
  };
}
