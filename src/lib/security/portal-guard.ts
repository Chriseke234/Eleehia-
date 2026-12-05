import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  evaluatePortalAccess,
  hasAdminPermission,
} from "@/lib/security/rbac";
import type {
  AdminPermission,
  AuthenticatedActor,
  WorkspaceId,
} from "@/types/domain";

/**
 * Server-side portal guard for Next.js App Router layouts and server components.
 * Enforces Revision 1.1 Section 3.3 & 4.3:
 * - Unauthenticated requests redirect to the portal's entry route.
 * - Authenticated users lacking the portal role (e.g., patient visiting /doctor,
 *   /hospital, or /admin) are strictly denied and redirected to their own portal.
 */
export async function requirePortalAccess(
  workspace: WorkspaceId
): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor();
  const verdict = evaluatePortalAccess(actor, workspace);

  if (!verdict.allowed) {
    redirect(verdict.redirectTo);
  }

  return verdict.actor;
}

/**
 * Server-side API guard for Route Handlers.
 * Returns either the authorised actor or a ready-to-return 401/403 NextResponse.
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
          : "You do not have permission to access this portal.";

    return {
      ok: false,
      response: NextResponse.json(
        { error: message, reason: verdict.reason },
        { status }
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
    return {
      ok: false,
      response: NextResponse.json(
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
