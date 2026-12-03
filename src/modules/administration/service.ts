import { z } from "zod";
import type { AuthenticatedActor, VerificationStatus } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * Eleehia Platform Administration Domain Module (Phase 5)
 * Architecture Spec Sections 4 & 16:
 * - Manages institutional & clinician verification, AI safety monitoring,
 *   and platform audit oversight.
 * - Explicitly prohibited from unrestricted access to patient clinical records.
 */

export const verificationDecisionSchema = z.object({
  decision: z.enum(["verified", "rejected", "under_review"]),
  reviewNotes: z.string().trim().min(5, "Please include concise verification notes").max(500),
});

export interface VerificationQueueItem {
  id: string;
  entityName: string;
  targetType: "hospital" | "professional" | "laboratory" | "pharmacy";
  credentialNumber: string;
  regulatoryBody: string;
  state: string;
  status: VerificationStatus;
  submittedAt: string;
  reviewNotes?: string;
}

export interface AISafetyEventItem {
  id: string;
  severity: "info" | "warning" | "urgent_care_escalation";
  triggerCategory: string;
  engineVersion: string;
  actionTaken: string;
  createdAt: string;
}

export interface AuditLogSummaryItem {
  id: string;
  action: string;
  resourceType: string;
  actorRole: string;
  accessContext: string;
  createdAt: string;
}

export function getAdminSnapshot() {
  const verificationQueue: VerificationQueueItem[] = [
    {
      id: "ver-101",
      entityName: "St. Nicholas Cardiac Annex, VI",
      targetType: "hospital",
      credentialNumber: "HEFAMAA-LG-31880",
      regulatoryBody: "HEFAMAA",
      state: "Lagos",
      status: "under_review",
      submittedAt: "2026-12-01T08:30:00Z",
    },
    {
      id: "ver-102",
      entityName: "Dr. Ibrahim Musa (Consultant Paediatrician)",
      targetType: "professional",
      credentialNumber: "MDCN/R/55902",
      regulatoryBody: "MDCN",
      state: "FCT Abuja",
      status: "pending",
      submittedAt: "2026-12-02T14:15:00Z",
    },
    {
      id: "ver-103",
      entityName: "Synlab Diagnostics Port Harcourt",
      targetType: "laboratory",
      credentialNumber: "MLSCN-LAB-7721",
      regulatoryBody: "MLSCN",
      state: "Rivers",
      status: "pending",
      submittedAt: "2026-12-02T17:40:00Z",
    },
    {
      id: "ver-104",
      entityName: "HealthPlus Pharmacy Garki",
      targetType: "pharmacy",
      credentialNumber: "PCN-RX-64019",
      regulatoryBody: "PCN",
      state: "FCT Abuja",
      status: "verified",
      submittedAt: "2026-11-28T11:00:00Z",
      reviewNotes: "PCN premises certificate and superintendent pharmacist licence confirmed.",
    },
  ];

  const aiSafetyEvents: AISafetyEventItem[] = [
    {
      id: "ais-001",
      severity: "urgent_care_escalation",
      triggerCategory: "cardiopulmonary_emergency",
      engineVersion: "eleehia-med-v1",
      actionTaken: "Displayed immediate emergency care guidance (112 / 767 Lagos); blocked routine advice.",
      createdAt: "2026-12-03T09:12:00Z",
    },
    {
      id: "ais-002",
      severity: "info",
      triggerCategory: "document_reference_range_flag",
      engineVersion: "eleehia-med-v1",
      actionTaken: "Tagged elevated LDL cholesterol as AI-extracted unverified summary for clinician review.",
      createdAt: "2026-12-03T11:04:00Z",
    },
  ];

  const recentAuditLogs: AuditLogSummaryItem[] = [
    {
      id: "aud-901",
      action: "prescription.create",
      resourceType: "prescriptions",
      actorRole: "healthcare_professional",
      accessContext: "explicit_patient_consent",
      createdAt: "2026-12-03T12:40:00Z",
    },
    {
      id: "aud-902",
      action: "lab.order_released",
      resourceType: "test_orders",
      actorRole: "laboratory_admin",
      accessContext: "authorised_lab_workflow",
      createdAt: "2026-12-03T12:15:00Z",
    },
    {
      id: "aud-903",
      action: "phr.read",
      resourceType: "health_records",
      actorRole: "patient",
      accessContext: "patient_self",
      createdAt: "2026-12-03T11:50:00Z",
    },
  ];

  return {
    verificationQueue,
    aiSafetyEvents,
    recentAuditLogs,
  };
}

export async function processVerificationDecision(params: {
  actor: AuthenticatedActor;
  verificationId: string;
  input: z.infer<typeof verificationDecisionSchema>;
}): Promise<
  | { ok: true; id: string; status: VerificationStatus; reviewNotes: string; reviewedBy: string; reviewedAt: string }
  | { ok: false; error: string; status: number }
> {
  const { actor, verificationId, input } = params;

  if (!canAccessWorkspace(actor.roles, "admin")) {
    return {
      ok: false,
      error: "Forbidden: Verification Officer or Platform Administrator role required.",
      status: 403,
    };
  }

  const reviewedAt = new Date().toISOString();

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("platform_admin")
      ? "platform_admin"
      : "verification_officer",
    action: `verification.${input.decision}`,
    resourceType: "verification_requests",
    accessContext: "platform_governance",
    metadata: {
      verificationId,
      decision: input.decision,
    },
  });

  return {
    ok: true,
    id: verificationId,
    status: input.decision,
    reviewNotes: input.reviewNotes,
    reviewedBy: actor.fullName,
    reviewedAt,
  };
}
