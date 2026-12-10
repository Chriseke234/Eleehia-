import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSafeInternalRedirect } from "@/lib/security/http-protection";
import { PRIVATE_NO_STORE_HEADERS } from "@/lib/security/portal-guard";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

/**
 * GET /auth/callback
 * Exchanges Supabase Auth PKCE `code` or `token_hash` + `type` links
 * (email confirmation, magic link, password recovery) for a persisted
 * server-side session cookie, then redirects safely to an internal route.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const typeParam = url.searchParams.get("type") as EmailOtpType | null;
  const rawNext = url.searchParams.get("next");

  const defaultDestination =
    typeParam === "recovery" ? "/reset-password" : "/patient";
  const safeNext = isSafeInternalRedirect(rawNext)
    ? rawNext!.trim()
    : defaultDestination;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(new URL("/login", url.origin), {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(safeNext, url.origin), {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }
  } else if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam)) {
    const { error } = await supabase.auth.verifyOtp({
      type: typeParam,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(new URL(safeNext, url.origin), {
        headers: PRIVATE_NO_STORE_HEADERS,
      });
    }
  }

  return NextResponse.redirect(
    new URL("/login?error=auth_callback_failed", url.origin),
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}
