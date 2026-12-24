import crypto from "node:crypto";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { hasAdminPermission, isSuperAdmin } from "@/lib/security/rbac";
import type { AdminPermission, AuthenticatedActor } from "@/types/domain";

/**
 * Revision 1.1 Section 8 & AC #13, #14, #15:
 * Two-Tier Administrator Governance (Super Administrator + Delegated Administrators).
 *
 * Security Invariants:
 * 1. Public administrator registration does NOT exist.
 * 2. Super administrators may provision administrators and assign any permission.
 * 3. Delegated administrators may invite/provision ONLY if granted `admin_provisioning`,
 *    and ONLY within their own assigned permissions — never granting `super_admin`,
 *    never self-escalating, and never modifying highest-level security controls.
 * 4. The last active super administrator can NEVER be suspended or removed.
 */

export type AdminTier = "super_admin" | "delegated_admin";

const SUPER_ADMIN_ONLY_PERMISSIONS: AdminPermission[] = [
  "security_administration",
  "admin_provisioning",
];

export interface AdminProvisioningInput {
  actor: AuthenticatedActor;
  targetEmail: string;
  targetUserId?: string | null;
  targetTier: AdminTier;
  requestedPermissions: AdminPermission[];
}

export function evaluateAdminProvisioningRequest(
  input: AdminProvisioningInput
): { allowed: boolean; reason?: string } {
  const { actor, targetUserId, targetTier, requestedPermissions } = input;

  if (actor.accountStatus === "suspended") {
    return { allowed: false, reason: "Suspended accounts cannot provision administrators." };
  }

  // Block self-escalation regardless of delegated permissions
  if (targetUserId && targetUserId === actor.userId && !isSuperAdmin(actor)) {
    return {
      allowed: false,
      reason: "Delegated administrators cannot modify or escalate their own permissions.",
    };
  }

  if (isSuperAdmin(actor)) {
    return { allowed: true };
  }

  // Must hold explicit admin_provisioning permission
  if (!hasAdminPermission(actor, "admin_provisioning")) {
    return {
      allowed: false,
      reason: "You do not have permission to provision administrator accounts.",
    };
  }

  // Delegated admins can never create or promote a super_admin
  if (targetTier === "super_admin") {
    return {
      allowed: false,
      reason: "Only a super administrator can provision super-administrator accounts.",
    };
  }

  // Delegated admins cannot grant highest-level security or provisioning controls
  const forbiddenHighRisk = requestedPermissions.filter((p) =>
    SUPER_ADMIN_ONLY_PERMISSIONS.includes(p)
  );
  if (forbiddenHighRisk.length > 0) {
    return {
      allowed: false,
      reason: `High-risk permissions require super-administrator authority: ${forbiddenHighRisk.join(", ")}.`,
    };
  }

  // Delegated admins cannot grant permissions they do not themselves hold
  const actorPerms = new Set(actor.adminPermissions ?? []);
  const unheld = requestedPermissions.filter((p) => !actorPerms.has(p));
  if (unheld.length > 0) {
    return {
      allowed: false,
      reason: `Cannot grant permissions outside your assigned authority: ${unheld.join(", ")}.`,
    };
  }

  return { allowed: true };
}

/**
 * Guards against removing or suspending the last active super administrator.
 */
export function evaluateSuperAdminRemoval(params: {
  actor: AuthenticatedActor;
  targetIsSuperAdmin: boolean;
  activeSuperAdminCount: number;
}): { allowed: boolean; reason?: string } {
  if (!isSuperAdmin(params.actor)) {
    return {
      allowed: false,
      reason: "Only a super administrator can suspend another administrator.",
    };
  }

  if (params.targetIsSuperAdmin && params.activeSuperAdminCount <= 1) {
    return {
      allowed: false,
      reason: "Cannot suspend or remove the last active super administrator.",
    };
  }

  return { allowed: true };
}

/**
 * Creates a signed, expiring administrator invitation and writes audit records.
 */
export async function createAdminInvitation(params: {
  actor: AuthenticatedActor;
  targetEmail: string;
  targetTier: AdminTier;
  requestedPermissions: AdminPermission[];
  expiresInHours?: number;
  origin?: string;
}): Promise<{
  ok: boolean;
  invitationId?: string;
  expiresAt?: string;
  emailSent?: boolean;
  invitePath?: string;
  error?: string;
  status?: number;
}> {
  const verdict = evaluateAdminProvisioningRequest({
    actor: params.actor,
    targetEmail: params.targetEmail,
    targetTier: params.targetTier,
    requestedPermissions: params.requestedPermissions,
  });

  if (!verdict.allowed) {
    return { ok: false, error: verdict.reason, status: 403 };
  }

  const serviceAdmin = createSupabaseAdminClient();
  const dbClient = serviceAdmin ?? (await createSupabaseServerClient());
  if (!dbClient) {
    return {
      ok: false,
      error: "Database connection is not configured.",
      status: 503,
    };
  }

  const normalizedEmail = params.targetEmail.trim().toLowerCase();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(
    Date.now() + (params.expiresInHours ?? 48) * 3600 * 1000
  ).toISOString();

  const { data, error } = await dbClient
    .from("admin_invitations")
    .insert({
      email: normalizedEmail,
      target_tier: params.targetTier,
      assigned_permissions: params.requestedPermissions,
      invitation_token_hash: tokenHash,
      status: "pending",
      invited_by: params.actor.userId,
      approved_by: isSuperAdmin(params.actor) ? params.actor.userId : null,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error:
        error?.message?.includes("row-level security")
          ? "Database permission policy blocked creating this invitation. Run migration 0021_admin_invitations_rls_policies.sql in Supabase SQL Editor or set SUPABASE_SERVICE_ROLE_KEY."
          : error?.message ?? "Failed to create invitation.",
      status: 500,
    };
  }

  // Non-fatal activity log append
  try {
    await dbClient.from("admin_activity_logs").insert({
      admin_user_id: params.actor.userId,
      action: "admin_invitation_created",
      target_type: "admin_invitation",
      target_id: data.id,
      reason: `Provisioned ${params.targetTier} invitation for ${normalizedEmail}`,
      metadata: {
        targetTier: params.targetTier,
        permissions: params.requestedPermissions,
      },
    });
  } catch {
    // Do not fail invitation creation if activity log RLS is stricter
  }

  // Dispatch Supabase Auth invitation email when service-role credentials are available
  let emailSent = false;
  if (serviceAdmin) {
    try {
      const baseOrigin =
        params.origin ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "https://eleehia.com";
      const { error: emailErr } =
        await serviceAdmin.auth.admin.inviteUserByEmail(normalizedEmail, {
          redirectTo: `${baseOrigin.replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent("/invite/accept")}`,
          data: {
            invited_admin: true,
            target_tier: params.targetTier,
          },
        });
      emailSent = !emailErr;
    } catch {
      emailSent = false;
    }
  }

  return {
    ok: true,
    invitationId: data.id as string,
    expiresAt,
    emailSent,
    invitePath: "/invite/accept",
  };
}
