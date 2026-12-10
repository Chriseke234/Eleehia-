/**
 * Security Spec Sections 9, 10 & 11:
 * HTTP Caching Privacy, CSRF Origin Protection & Open-Redirect Prevention.
 */

const SENSITIVE_PATH_PREFIXES = [
  "/patient",
  "/doctor",
  "/professional",
  "/hospital",
  "/laboratory",
  "/pharmacy",
  "/admin",
  "/login",
  "/signup",
  "/auth",
  "/forgot-password",
  "/reset-password",
];

const PUBLIC_CACHEABLE_API_PREFIXES = ["/api/discovery"];

const CSRF_EXEMPT_SIGNED_WEBHOOKS = ["/api/payments/webhook"];

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Determines whether a pathname carries authenticated, private, or clinical data
 * and MUST receive `Cache-Control: private, no-store, no-cache, must-revalidate`.
 */
export function isSensitiveRoutePath(pathname: string): boolean {
  if (
    SENSITIVE_PATH_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return true;
  }

  if (pathname.startsWith("/api/")) {
    return !PUBLIC_CACHEABLE_API_PREFIXES.some(
      (pub) => pathname === pub || pathname.startsWith(`${pub}/`)
    );
  }

  return false;
}

/**
 * Validates that browser-originated mutating API requests come from the same
 * trusted host (CSRF defense-in-depth alongside SameSite cookies).
 * Signed external webhooks (e.g. Paystack) are verified by HMAC signature instead.
 */
export function validateCsrfOrigin(params: {
  method: string;
  pathname: string;
  originHeader: string | null;
  hostHeader: string | null;
}): { valid: boolean; reason?: string } {
  const { method, pathname, originHeader, hostHeader } = params;

  if (!MUTATING_METHODS.has(method.toUpperCase())) {
    return { valid: true };
  }

  if (!pathname.startsWith("/api/")) {
    return { valid: true };
  }

  if (
    CSRF_EXEMPT_SIGNED_WEBHOOKS.some(
      (exempt) => pathname === exempt || pathname.startsWith(`${exempt}/`)
    )
  ) {
    return { valid: true };
  }

  // Non-browser server-to-server calls without an Origin header are allowed
  // only if authenticated; browser cross-site POSTs always send Origin.
  if (!originHeader) {
    return { valid: true };
  }

  if (!hostHeader) {
    return { valid: false, reason: "Missing Host header." };
  }

  try {
    const parsedOrigin = new URL(originHeader);
    if (parsedOrigin.host.toLowerCase() !== hostHeader.toLowerCase()) {
      return {
        valid: false,
        reason: `Cross-site origin '${parsedOrigin.host}' does not match host '${hostHeader}'.`,
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: "Malformed Origin header." };
  }
}

/**
 * Prevents open-redirect vulnerabilities by permitting only internal relative paths.
 */
export function isSafeInternalRedirect(target: string | null | undefined): boolean {
  if (!target) return false;
  const trimmed = target.trim();
  if (!trimmed.startsWith("/")) return false;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return false;
  if (/[\r\n]/.test(trimmed)) return false;
  return true;
}
