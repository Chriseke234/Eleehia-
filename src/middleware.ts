import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";
import {
  isSensitiveRoutePath,
  validateCsrfOrigin,
} from "@/lib/security/http-protection";

/**
 * Global Edge Middleware (Security Spec Sections 9, 10, 11):
 * 1. Validates CSRF Origin on mutating /api/* routes (excluding signed webhooks).
 * 2. Refreshes Supabase Auth session cookies.
 * 3. Enforces `Cache-Control: private, no-store, no-cache, must-revalidate`
 *    and `Vary: Cookie` on all sensitive portal & API responses to prevent
 *    cross-user cache leakage.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const csrf = validateCsrfOrigin({
    method: request.method,
    pathname,
    originHeader: request.headers.get("origin"),
    hostHeader: request.headers.get("host"),
  });

  if (!csrf.valid) {
    return NextResponse.json(
      { error: "Forbidden: cross-site request origin rejected." },
      {
        status: 403,
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
          Vary: "Cookie",
        },
      }
    );
  }

  const response = await updateSupabaseSession(request);

  if (isSensitiveRoutePath(pathname)) {
    response.headers.set(
      "Cache-Control",
      "private, no-store, no-cache, must-revalidate"
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Vary", "Cookie");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|images/|manifest.json|sw.js).*)",
  ],
};
