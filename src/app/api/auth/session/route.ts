import { getCurrentActor } from "@/modules/identity/service";
import { privateJsonResponse } from "@/lib/security/portal-guard";
import {
  getAccessibleWorkspaces,
  getDefaultHomeRoute,
} from "@/lib/security/rbac";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/session
 * Returns lightweight, verified session metadata for the current browser user
 * so public navigation and post-login flows can route directly to the user's
 * active workspace without leaking sensitive clinical data.
 */
export async function GET() {
  const actor = await getCurrentActor();

  if (!actor || actor.accountStatus === "suspended") {
    return privateJsonResponse(
      {
        authenticated: false,
        suspended: actor?.accountStatus === "suspended",
      },
      { status: 200 }
    );
  }

  return privateJsonResponse(
    {
      authenticated: true,
      fullName: actor.fullName,
      email: actor.email,
      roles: actor.roles,
      accessibleWorkspaces: getAccessibleWorkspaces(actor.roles),
      homeRoute: getDefaultHomeRoute(actor.roles),
    },
    { status: 200 }
  );
}
