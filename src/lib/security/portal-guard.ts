import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  evaluatePortalAccess,
  hasAdminPermission,
} from "@/lib/security/rbac";
import { recordSecurityEvent } from "@/lib/security/monitor";
import type {
  AdminPermission,
  AuthenticatedActor,
  WorkspaceId,
} from "@/types/domain";

export const PRIVATE_NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Vary: "Cookie",
};

/**
 * Helper to return a JSON response guaranteed not to be publicly cached.
 */
export function privateJsonResponse(
  body: unknown,
  init?: { status?: number; headers?: Record<string, string> }
): NextResponse {
  return NextResponse.json(body, {
    status: init?.status ?? 200,
    headers: {
      ...PRIVATE_NO_STORE_HEADERS,
      ...(init?.headers ?? {}),
    },
  });
}

const PROVIDER_WORKSPACES = new Set<WorkspaceId>([
  "professional",
  "hospital",
  "laboratory",
  "pharmacy",
]);

/**
 * Enforces that doctors, allied clinicians, hospitals, labs, and pharmacies
 * have passed Eleehia credential verification (`verification_status === 'verified'`)
 * regardless of whether they authenticated via email/password or Google OAuth.
 */
async function checkProviderVerificationGate(
  actor: AuthenticatedActor,
  workspace: WorkspaceId
): Promise<
  | { verified: true }
  | { verified: false; status: string }
> {
  if (!PROVIDER_WORKSPACES.has(workspace)) {
    return { verified: true };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    // Allow local/unit-test environments without a live Supabase connection
    return { verified: true };
  }

  if (workspace === "professional") {
    const { data: prof } = await supabase
      .from("healthcare_professionals")
      .select("verification_status")
      .eq("user_id", actor.userId)
      .maybeSingle();

    const status = String(prof?.verification_status ?? "incomplete");
    return status === "verified"
      ? { verified: true }
      : { verified: false, status };
  }

  const orgId = actor.organisations[0]?.organisationId ?? null;
  if (!orgId) {
    return { verified: false, status: "incomplete" };
  }

  const { data: org } = await supabase
    .from("organisations")
    .select("verification_status")
    .eq("id", orgId)
    .maybeSingle();

  const status = String(org?.verification_status ?? "pending");
  return status === "verified"
    ? { verified: true }
    : { verified: false, status };
}

/**
 * Server-side portal guard for Next.js App Router layouts and server components.
 * Logs unauthorized portal/admin access attempts as structured security events.
 */
export async function requirePortalAccess(
  workspace: WorkspaceId
): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor();
  const verdict = evaluatePortalAccess(actor, workspace);

  if (!verdict.allowed) {
    if (verdict.reason === "forbidden_role") {
      await recordSecurityEvent({
        userId: actor?.userId ?? null,
        eventType:
          workspace === "admin"
            ? "unauthorized_admin_attempt"
            : "unauthorized_portal_attempt",
        severity: workspace === "admin" ? "high" : "medium",
        path: `/${workspace}`,
        details: { attemptedWorkspace: workspace },
      });
    }
    redirect(verdict.redirectTo);
  }

  const verification = await checkProviderVerificationGate(
    verdict.actor,
    workspace
  );
  if (!verification.verified) {
    redirect(
      `/verification-pending?workspace=${encodeURIComponent(workspace)}&status=${encodeURIComponent(verification.status)}`
    );
  }

  return verdict.actor;
}

/**
 * Server-side API guard for Route Handlers.
 * Returns either the authorised actor or a private no-store 401/403 NextResponse.
 */
export async function requireApiPortalAccess(
  workspace: WorkspaceId
): Promise<
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; response: NextResponse }
> {
  const actor = await getCurrentActor();
  const verdict = evaluatePortalAccess(actor, workspace);

  if (!verdict.allowed) {
    const status = verdict.reason === "unauthenticated" ? 401 : 403;
    const message =
      verdict.reason === "unauthenticated"
        ? "Please sign in to continue."
        : verdict.reason === "account_suspended"
          ? "Your account is currently suspended."
          : "You do not have permission to access this resource.";

    if (verdict.reason === "forbidden_role") {
      await recordSecurityEvent({
        userId: actor?.userId ?? null,
        eventType:
          workspace === "admin"
            ? "unauthorized_admin_attempt"
            : "unauthorized_portal_attempt",
        severity: workspace === "admin" ? "high" : "medium",
        path: `/api/${workspace}`,
        details: { attemptedWorkspace: workspace },
      });
    }

    return {
      ok: false,
      response: privateJsonResponse(
        { error: message, reason: verdict.reason },
        { status }
      ),
    };
  }

  const verification = await checkProviderVerificationGate(
    verdict.actor,
    workspace
  );
  if (!verification.verified) {
    return {
      ok: false,
      response: privateJsonResponse(
        {
          error:
            "Credential verification is required before accessing this workspace.",
          reason: "verification_required",
          verificationStatus: verification.status,
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, actor: verdict.actor };
}

/**
 * Server-side API guard for scoped administrator permissions.
 */
export async function requireApiAdminPermission(
  permission: AdminPermission
): Promise<
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; response: NextResponse }
> {
  const base = await requireApiPortalAccess("admin");
  if (!base.ok) return base;

  if (!hasAdminPermission(base.actor, permission)) {
    await recordSecurityEvent({
      userId: base.actor.userId,
      eventType: "unauthorized_admin_attempt",
      severity: "high",
      details: { requiredPermission: permission },
    });

    return {
      ok: false,
      response: privateJsonResponse(
        {
          error: "Your administrator account does not hold this permission.",
          requiredPermission: permission,
        },
        { status: 403 }
      ),
    };
  }

  return base;
}
