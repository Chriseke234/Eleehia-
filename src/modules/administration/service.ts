import { z } from "zod";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import type {
  AdminPermission,
  AuthenticatedActor,
  VerificationStatus,
} from "@/types/domain";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { recordAuditEvent } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/utilities/format";

const REMOVED_DEMO_ORG_SLUGS = new Set([
  "lagoon-crest-specialist-hospital",
  "zankli-annex-abuja",
  "clina-lancet-ikeja",
  "medplus-yaba",
]);

export const verificationDecisionSchema = z.object({
  decision: z.enum(["verified", "rejected", "under_review"]),
  reviewNotes: z
    .string()
    .trim()
    .min(5, "Please include concise verification notes")
    .max(500),
});

export const providerStatusUpdateSchema = z.object({
  targetKind: z.enum(["organisation", "professional"]),
  status: z.enum(["verified", "suspended", "pending", "rejected"]),
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a brief reason for this change.")
    .max(300),
});

export interface VerificationQueueItem {
  id: string;
  targetId?: string;
  entityName: string;
  targetType: "hospital" | "professional" | "laboratory" | "pharmacy";
  credentialNumber: string;
  regulatoryBody: string;
  state: string;
  city?: string;
  specialty?: string | null;
  status: VerificationStatus;
  submittedAt: string;
  reviewNotes?: string;
  submittedDocumentsCount?: number;
  submittedDocuments?: Array<{ name: string; url?: string }>;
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

export interface AdminOverviewMetrics {
  totalPatients: number;
  verifiedOrganisations: number;
  pendingVerifications: number;
  verifiedProfessionals: number;
  totalSafetyEvents: number;
  urgentSafetyEvents: number;
  totalAuditLogs: number;
  activeAdmins: number;
}

export interface AdminDirectoryOrganisation {
  id: string;
  name: string;
  orgType: "hospital" | "clinic" | "laboratory" | "pharmacy";
  city: string;
  state: string;
  phone: string;
  licenseNumber: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export interface AdminDirectoryProfessional {
  id: string;
  fullName: string;
  email: string;
  specialty: string;
  licenseNumber: string;
  yearsExperience: number;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export interface AdminTeamMember {
  userId: string;
  fullName: string;
  email: string;
  roles: string[];
  permissions: AdminPermission[];
  accountStatus: string;
  createdAt: string;
}

export interface AdminInvitationRecord {
  id: string;
  email: string;
  targetTier: "super_admin" | "delegated_admin";
  permissions: AdminPermission[];
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
}

async function getAdminReadClient() {
  return createSupabaseAdminClient() ?? (await createSupabaseServerClient());
}

function regulatoryBodyForType(
  targetType: VerificationQueueItem["targetType"]
): string {
  switch (targetType) {
    case "professional":
      return "MDCN";
    case "laboratory":
      return "MLSCN";
    case "pharmacy":
      return "PCN";
    default:
      return "HEFAMAA / State MoH";
  }
}

export async function getAdminSnapshot() {
  const emptyMetrics: AdminOverviewMetrics = {
    totalPatients: 0,
    verifiedOrganisations: 0,
    pendingVerifications: 0,
    verifiedProfessionals: 0,
    totalSafetyEvents: 0,
    urgentSafetyEvents: 0,
    totalAuditLogs: 0,
    activeAdmins: 0,
  };

  const supabase = await getAdminReadClient();
  if (!supabase) {
    return {
      verificationQueue: [] as VerificationQueueItem[],
      aiSafetyEvents: [] as AISafetyEventItem[],
      recentAuditLogs: [] as AuditLogSummaryItem[],
      metrics: emptyMetrics,
    };
  }

  const [
    { data: verRows },
    { data: safetyRows },
    { data: auditRows },
    { count: totalPatients },
    { count: verifiedOrganisations },
    { count: pendingVerifications },
    { count: verifiedProfessionals },
    { count: totalSafetyEvents },
    { count: urgentSafetyEvents },
    { count: totalAuditLogs },
    { count: activeAdmins },
  ] = await Promise.all([
    supabase
      .from("verification_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("ai_safety_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("audit_logs")
      .select("id, action, resource_type, actor_role, access_context, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("patients").select("id", { count: "exact", head: true }),
    supabase
      .from("organisations")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "verified"),
    supabase
      .from("verification_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review"]),
    supabase
      .from("healthcare_professionals")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "verified"),
    supabase
      .from("ai_safety_events")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("ai_safety_events")
      .select("id", { count: "exact", head: true })
      .eq("severity", "urgent_care_escalation"),
    supabase.from("audit_logs").select("id", { count: "exact", head: true }),
    supabase
      .from("user_roles")
      .select("user_id", { count: "exact", head: true })
      .in("role", ["super_admin", "platform_admin", "verification_officer"]),
  ]);

  // Hydrate real organisation and healthcare_professional names & license numbers
  const orgTargetIds = (verRows ?? [])
    .filter((v) => v.target_type !== "professional")
    .map((v) => String(v.target_id))
    .filter(isValidUuid);
  const profTargetIds = (verRows ?? [])
    .filter((v) => v.target_type === "professional")
    .map((v) => String(v.target_id))
    .filter(isValidUuid);

  const [orgLookup, profLookup] = await Promise.all([
    orgTargetIds.length > 0
      ? supabase
          .from("organisations")
          .select("id, name, org_type, city, state, registration_number, slug")
          .in("id", orgTargetIds)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    profTargetIds.length > 0
      ? supabase
          .from("healthcare_professionals")
          .select(
            "id, title, specialty, license_number, regulatory_body, user_profiles(full_name)"
          )
          .in("id", profTargetIds)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
  ]);

  const orgMap = new Map<string, Record<string, unknown>>();
  for (const org of orgLookup.data ?? []) {
    orgMap.set(String(org.id), org as Record<string, unknown>);
  }

  const profMap = new Map<string, Record<string, unknown>>();
  for (const prof of profLookup.data ?? []) {
    profMap.set(String(prof.id), prof as Record<string, unknown>);
  }

  const verificationQueue: VerificationQueueItem[] = (verRows ?? [])
    .filter((v) => {
      const org = orgMap.get(String(v.target_id));
      return !org || !REMOVED_DEMO_ORG_SLUGS.has(String(org.slug ?? ""));
    })
    .map((v) => {
      const targetType = v.target_type as VerificationQueueItem["targetType"];
      const targetId = String(v.target_id);
      const docs = Array.isArray(v.submitted_documents)
        ? (v.submitted_documents as Array<Record<string, unknown>>).map(
            (doc, idx) => ({
              name:
                (typeof doc?.name === "string" && doc.name) ||
                (typeof doc?.fileName === "string" && doc.fileName) ||
                `Credential Document ${idx + 1}`,
              url: typeof doc?.url === "string" ? doc.url : undefined,
            })
          )
        : [];

      if (targetType === "professional") {
        const prof = profMap.get(targetId);
        const profileRel = prof?.user_profiles as
          | { full_name?: string }
          | Array<{ full_name?: string }>
          | null
          | undefined;
        const rawName = Array.isArray(profileRel)
          ? profileRel[0]?.full_name
          : profileRel?.full_name;
        const titlePrefix = prof?.title ? `${String(prof.title)} ` : "";
        const entityName = rawName
          ? `${titlePrefix}${rawName}`.trim()
          : `Clinician Application (${targetId.slice(0, 8)})`;

        return {
          id: v.id as string,
          targetId,
          entityName,
          targetType,
          credentialNumber:
            (prof?.license_number as string) || `REF-${targetId.slice(0, 8)}`,
          regulatoryBody:
            (typeof prof?.regulatory_body === "string" && prof.regulatory_body) ||
            regulatoryBodyForType(targetType),
          state: "Nigeria",
          specialty: (prof?.specialty as string | null) ?? null,
          status: v.status as VerificationStatus,
          submittedAt: v.created_at as string,
          reviewNotes: (v.review_notes as string | null) ?? undefined,
          submittedDocumentsCount: docs.length,
          submittedDocuments: docs,
        };
      }

      const org = orgMap.get(targetId);
      return {
        id: v.id as string,
        targetId,
        entityName:
          (org?.name as string) ||
          `${targetType.charAt(0).toUpperCase() + targetType.slice(1)} Application (${targetId.slice(0, 8)})`,
        targetType,
        credentialNumber:
          (org?.registration_number as string) || `REG-${targetId.slice(0, 8)}`,
        regulatoryBody: regulatoryBodyForType(targetType),
        state: (org?.state as string) || "Nigeria",
        city: (org?.city as string) || undefined,
        status: v.status as VerificationStatus,
        submittedAt: v.created_at as string,
        reviewNotes: (v.review_notes as string | null) ?? undefined,
        submittedDocumentsCount: docs.length,
        submittedDocuments: docs,
      };
    });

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
    metrics: {
      totalPatients: totalPatients ?? 0,
      verifiedOrganisations: verifiedOrganisations ?? 0,
      pendingVerifications: pendingVerifications ?? 0,
      verifiedProfessionals: verifiedProfessionals ?? 0,
      totalSafetyEvents: totalSafetyEvents ?? 0,
      urgentSafetyEvents: urgentSafetyEvents ?? 0,
      totalAuditLogs: totalAuditLogs ?? 0,
      activeAdmins: activeAdmins ?? 0,
    },
  };
}

export async function processVerificationDecision(params: {
  actor: AuthenticatedActor;
  verificationId: string;
  input: z.infer<typeof verificationDecisionSchema>;
}): Promise<
  | {
      ok: true;
      id: string;
      status: VerificationStatus;
      reviewNotes: string;
      reviewedBy: string;
      reviewedAt: string;
    }
  | { ok: false; error: string; status: number }
> {
  const { actor, verificationId, input } = params;

  if (!canAccessWorkspace(actor.roles, "admin")) {
    return {
      ok: false,
      error:
        "Forbidden: Verification Officer or Platform Administrator role required.",
      status: 403,
    };
  }

  const reviewedAt = new Date().toISOString();

  // Persist to Supabase when connected and verificationId is a real UUID
  const supabase = await getAdminReadClient();
  if (supabase && isValidUuid(verificationId)) {
    const { data: verRow, error: updateErr } = await supabase
      .from("verification_requests")
      .update({
        status: input.decision,
        review_notes: input.reviewNotes,
        reviewer_user_id: actor.userId,
        updated_at: reviewedAt,
      })
      .eq("id", verificationId)
      .select("id, target_type, target_id")
      .maybeSingle();

    if (updateErr) {
      return {
        ok: false,
        error: "Unable to save verification decision to database.",
        status: 500,
      };
    }

    // Cascade the decision to the target organisation or healthcare professional
    if (verRow?.target_id && isValidUuid(String(verRow.target_id))) {
      const targetTable =
        verRow.target_type === "professional"
          ? "healthcare_professionals"
          : "organisations";
      await supabase
        .from(targetTable)
        .update({ verification_status: input.decision })
        .eq("id", verRow.target_id);
    }
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("super_admin")
      ? "super_admin"
      : actor.roles.includes("platform_admin")
        ? "platform_admin"
        : "verification_officer",
    action: `verification.${input.decision}`,
    resourceType: "verification_requests",
    resourceId: isValidUuid(verificationId) ? verificationId : undefined,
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

export async function getAdminDirectoryData(): Promise<{
  organisations: AdminDirectoryOrganisation[];
  professionals: AdminDirectoryProfessional[];
}> {
  const supabase = await getAdminReadClient();
  if (!supabase) {
    return { organisations: [], professionals: [] };
  }

  const [{ data: orgRows }, { data: profRows }] = await Promise.all([
    supabase
      .from("organisations")
      .select(
        "id, name, slug, org_type, city, state, phone, registration_number, verification_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("healthcare_professionals")
      .select(
        "id, title, specialty, license_number, years_experience, verification_status, created_at, user_profiles(full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const organisations: AdminDirectoryOrganisation[] = (orgRows ?? [])
    .filter((r) => !REMOVED_DEMO_ORG_SLUGS.has(String(r.slug ?? "")))
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      orgType:
        (r.org_type as AdminDirectoryOrganisation["orgType"]) || "hospital",
      city: (r.city as string) || "—",
      state: (r.state as string) || "Nigeria",
      phone: (r.phone as string) || "—",
      licenseNumber: (r.registration_number as string) || "Not provided",
      verificationStatus:
        (r.verification_status as VerificationStatus) || "pending",
      createdAt: String(r.created_at),
    }));

  const professionals: AdminDirectoryProfessional[] = (profRows ?? []).map((r) => {
    const profileRel = r.user_profiles as
      | { full_name?: string; email?: string }
      | Array<{ full_name?: string; email?: string }>
      | null
      | undefined;
    const prof = Array.isArray(profileRel) ? profileRel[0] : profileRel;
    const prefix = r.title ? `${String(r.title)} ` : "";
    return {
      id: String(r.id),
      fullName: `${prefix}${prof?.full_name || "Registered Clinician"}`.trim(),
      email: prof?.email || "—",
      specialty: (r.specialty as string) || "General Practice",
      licenseNumber: (r.license_number as string) || "Not provided",
      yearsExperience: Number(r.years_experience ?? 0),
      verificationStatus:
        (r.verification_status as VerificationStatus) || "pending",
      createdAt: String(r.created_at),
    };
  });

  return { organisations, professionals };
}

export async function updateEntityVerificationStatus(params: {
  actor: AuthenticatedActor;
  targetId: string;
  input: z.infer<typeof providerStatusUpdateSchema>;
}): Promise<
  | { ok: true; id: string; verificationStatus: VerificationStatus }
  | { ok: false; error: string; status: number }
> {
  const { actor, targetId, input } = params;
  if (!canAccessWorkspace(actor.roles, "admin")) {
    return { ok: false, error: "Administrator role required.", status: 403 };
  }
  if (!isValidUuid(targetId)) {
    return { ok: false, error: "Invalid provider identifier.", status: 400 };
  }

  const supabase = await getAdminReadClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const table =
    input.targetKind === "professional"
      ? "healthcare_professionals"
      : "organisations";

  const { data, error } = await supabase
    .from(table)
    .update({ verification_status: input.status })
    .eq("id", targetId)
    .select("id, verification_status")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Provider record not found.", status: 404 };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("super_admin")
      ? "super_admin"
      : "platform_admin",
    action: `provider.status_${input.status}`,
    resourceType: table,
    resourceId: targetId,
    accessContext: "platform_governance",
    metadata: {
      targetKind: input.targetKind,
      status: input.status,
      reason: input.reason,
    },
  });

  return {
    ok: true,
    id: String(data.id),
    verificationStatus: data.verification_status as VerificationStatus,
  };
}

export async function getAdminTeamData(): Promise<{
  admins: AdminTeamMember[];
  invitations: AdminInvitationRecord[];
}> {
  const supabase = await getAdminReadClient();
  if (!supabase) {
    return { admins: [], invitations: [] };
  }

  const [{ data: roleRows }, { data: permRows }, { data: inviteRows }] =
    await Promise.all([
      supabase
        .from("user_roles")
        .select("user_id, role, user_profiles(full_name, email, account_status, created_at)")
        .in("role", ["super_admin", "platform_admin", "verification_officer"]),
      supabase
        .from("admin_permission_grants")
        .select("user_id, permission")
        .is("revoked_at", null),
      supabase
        .from("admin_invitations")
        .select("id, email, target_tier, assigned_permissions, status, expires_at, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const permsByUser = new Map<string, AdminPermission[]>();
  for (const row of permRows ?? []) {
    const uid = String(row.user_id);
    const list = permsByUser.get(uid) ?? [];
    list.push(row.permission as AdminPermission);
    permsByUser.set(uid, list);
  }

  const adminMap = new Map<string, AdminTeamMember>();
  for (const row of roleRows ?? []) {
    const uid = String(row.user_id);
    const profileRel = row.user_profiles as
      | { full_name?: string; email?: string; account_status?: string; created_at?: string }
      | Array<{ full_name?: string; email?: string; account_status?: string; created_at?: string }>
      | null
      | undefined;
    const profile = Array.isArray(profileRel) ? profileRel[0] : profileRel;

    const existing = adminMap.get(uid);
    if (existing) {
      if (!existing.roles.includes(String(row.role))) {
        existing.roles.push(String(row.role));
      }
    } else {
      adminMap.set(uid, {
        userId: uid,
        fullName: profile?.full_name || "Eleehia Administrator",
        email: profile?.email || "—",
        roles: [String(row.role)],
        permissions: permsByUser.get(uid) ?? [],
        accountStatus: profile?.account_status || "active",
        createdAt: profile?.created_at || new Date().toISOString(),
      });
    }
  }

  const invitations: AdminInvitationRecord[] = (inviteRows ?? []).map((inv) => ({
    id: String(inv.id),
    email: String(inv.email),
    targetTier:
      (inv.target_tier as AdminInvitationRecord["targetTier"]) ||
      "delegated_admin",
    permissions: Array.isArray(inv.assigned_permissions)
      ? (inv.assigned_permissions as AdminPermission[])
      : [],
    status: (inv.status as AdminInvitationRecord["status"]) || "pending",
    expiresAt: String(inv.expires_at),
    createdAt: String(inv.created_at),
  }));

  return {
    admins: Array.from(adminMap.values()),
    invitations,
  };
}

export async function revokeAdminInvitation(params: {
  actor: AuthenticatedActor;
  invitationId: string;
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const { actor, invitationId } = params;
  if (!isValidUuid(invitationId)) {
    return { ok: false, error: "Invalid invitation identifier.", status: 400 };
  }

  const supabase = await getAdminReadClient();
  if (!supabase) {
    return { ok: false, error: "Database connection unavailable.", status: 503 };
  }

  const { data, error } = await supabase
    .from("admin_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("status", "pending")
    .select("id, email")
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: "Pending invitation not found or already resolved.",
      status: 404,
    };
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: actor.roles.includes("super_admin")
      ? "super_admin"
      : "platform_admin",
    action: "admin.invitation_revoked",
    resourceType: "admin_invitations",
    resourceId: invitationId,
    accessContext: "platform_governance",
    metadata: { email: data.email },
  });

  return { ok: true };
}
