import type { AppRole, AuthenticatedActor } from "@/types/domain";
import { isSafeInternalRedirect } from "@/lib/security/http-protection";
import { canAccessWorkspace, getDefaultHomeRoute } from "@/lib/security/rbac";

const AUTH_LOOP_PREFIXES = [
  "/login",
  "/signup",
  "/admin/login",
  "/forgot-password",
  "/auth/callback",
];

function isAuthLoopPath(path: string): boolean {
  const pathname = path.split("?")[0] ?? path;
  return AUTH_LOOP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Resolves a safe post-authentication destination.
 * Rejects open redirects and prevents bouncing back to /login or /signup.
 */
export function resolvePostAuthDestination(params: {
  next?: string | null;
  roles: AppRole[];
  fallback?: string;
}): string {
  const { next, roles, fallback } = params;

  if (next && isSafeInternalRedirect(next) && !isAuthLoopPath(next)) {
    return next.trim();
  }

  if (fallback && isSafeInternalRedirect(fallback) && !isAuthLoopPath(fallback)) {
    return fallback.trim();
  }

  return getDefaultHomeRoute(roles);
}

/**
 * Determines whether an already-signed-in user visiting an auth or onboarding
 * page should be redirected straight to their authenticated workspace.
 *
 * Security & UX guarantees:
 * - Suspended accounts are never redirected in a loop away from /login?status=suspended.
 * - Patients visiting /doctor/onboarding or /hospital/onboarding to apply for a
 *   provider account are NOT redirected away unless they already hold that role.
 */
export function getAuthenticatedAuthPageRedirect(params: {
  actor: AuthenticatedActor | null;
  pathname: string;
  next?: string | null;
  status?: string | null;
}): string | null {
  const { actor, pathname, next, status } = params;

  if (!actor || actor.accountStatus === "suspended" || status === "suspended") {
    return null;
  }

  if (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password"
  ) {
    return resolvePostAuthDestination({ next, roles: actor.roles });
  }

  if (pathname === "/admin/login" && canAccessWorkspace(actor.roles, "admin")) {
    return "/admin";
  }

  if (
    pathname === "/doctor/onboarding" &&
    canAccessWorkspace(actor.roles, "professional")
  ) {
    return "/doctor";
  }

  if (
    pathname === "/hospital/onboarding" &&
    canAccessWorkspace(actor.roles, "hospital")
  ) {
    return "/hospital";
  }

  return null;
}
