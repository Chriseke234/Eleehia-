import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor, VerificationStatus } from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";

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

export async function getAdminSnapshot() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      verificationQueue: [] as VerificationQueueItem[],
      aiSafetyEvents: [] as AISafetyEventItem[],
      recentAuditLogs: [] as AuditLogSummaryItem[],
    };
  }

  const [{ data: verRows }, { data: safetyRows }, { data: auditRows }] =
    await Promise.all([
      supabase
        .from("verification_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("ai_safety_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("audit_logs")
        .select("id, action, resource_type, actor_role, access_context, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const verificationQueue: VerificationQueueItem[] = (verRows ?? []).map((v) => ({
    id: v.id as string,
    entityName: `${String(v.target_type)} application`,
    targetType: v.target_type as VerificationQueueItem["targetType"],
    credentialNumber: String(v.target_id).slice(0, 8),
    regulatoryBody: "Registry Check",
    state: "Nigeria",
    status: v.status as VerificationStatus,
    submittedAt: v.created_at as string,
    reviewNotes: (v.review_notes as string | null) ?? undefined,
  }));

  const aiSafetyEvents: AISafetyEventItem[] = (safetyRows ?? []).map((s) => ({
    id: s.id as string,
    severity: s.severity as AISafetyEventItem["severity"],
    triggerCategory: s.trigger_category as string,
    engineVersion: "eleehia-med-v2",
    actionTaken: s.action_taken as string,
    createdAt: s.created_at as string,
  }));

  const recentAuditLogs: AuditLogSummaryItem[] = (auditRows ?? []).map((a) => ({
    id: a.id as string,
    action: a.action as string,
    resourceType: a.resource_type as string,
    actorRole: (a.actor_role as string) || "member",
    accessContext: (a.access_context as string) || "standard",
    createdAt: a.created_at as string,
  }));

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
