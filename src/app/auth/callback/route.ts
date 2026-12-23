import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { isSafeInternalRedirect } from "@/lib/security/http-protection";
import { PRIVATE_NO_STORE_HEADERS } from "@/lib/security/portal-guard";

type CookieToSet = {
  name: string;
  value: string;
  options?: CookieOptions;
};

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function resolveRequestOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost && process.env.NODE_ENV === "production") {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

/**
 * GET /auth/callback
 * Exchanges Supabase Auth PKCE `code` or `token_hash` + `type` links
 * (email confirmation, Google OAuth, magic link, password recovery) for a
 * persisted server-side session cookie attached directly to the redirect response.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = resolveRequestOrigin(request);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const typeParam = url.searchParams.get("type") as EmailOtpType | null;
  const rawNext = url.searchParams.get("next");

  const defaultDestination =
    typeParam === "recovery" ? "/reset-password" : "/patient";
  const safeNext = isSafeInternalRedirect(rawNext)
    ? rawNext!.trim()
    : defaultDestination;

  const { url: supabaseUrl, anonKey, configured } = getSupabaseEnv();
  if (!configured) {
    return NextResponse.redirect(new URL("/login", origin), {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }

  const pendingCookies: CookieToSet[] = [];
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({
            name,
            value,
            options: {
              ...options,
              sameSite: options?.sameSite ?? "lax",
              path: options?.path ?? "/",
              secure: options?.secure ?? process.env.NODE_ENV === "production",
            },
          });
        });
      },
    },
  });

  let exchanged = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    exchanged = !error;
  } else if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam)) {
    const { error } = await supabase.auth.verifyOtp({
      type: typeParam,
      token_hash: tokenHash,
    });
    exchanged = !error;
  }

  if (exchanged) {
    const redirectResponse = NextResponse.redirect(new URL(safeNext, origin), {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
    pendingCookies.forEach(({ name, value, options }) =>
      redirectResponse.cookies.set(name, value, options)
    );
    return redirectResponse;
  }

  // If the user refreshed `/auth/callback` after their session was already established,
  // send them straight to their destination instead of showing an expired-link error.
  const {
    data: { user: existingUser },
  } = await supabase.auth.getUser();
  if (existingUser) {
    return NextResponse.redirect(new URL(safeNext, origin), {
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }

  return NextResponse.redirect(
    new URL("/login?error=auth_callback_failed", origin),
    { headers: PRIVATE_NO_STORE_HEADERS }
  );
}
