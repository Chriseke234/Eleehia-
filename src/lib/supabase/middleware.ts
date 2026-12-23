import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";
import { getAuthenticatedAuthPageRedirect } from "@/lib/security/auth-routing";
import type { AppRole, AuthenticatedActor } from "@/types/domain";

type CookieToSet = {
  name: string;
  value: string;
  options?: CookieOptions;
};

const AUTH_GATE_PATHS = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/admin/login",
  "/doctor/onboarding",
  "/hospital/onboarding",
]);

/**
 * Refreshes Supabase Auth session cookies on incoming requests so signed-in
 * users stay signed in seamlessly across reloads and browser restarts.
 * Also redirects already-signed-in users away from auth pages directly to
 * their active workspace with zero login-form flash.
 */
const AUTH_ALIAS_REDIRECTS: Record<string, string> = {
  "/sign-in": "/login",
  "/signin": "/login",
  "/sign-up": "/signup",
  "/register": "/signup",
};

export async function updateSupabaseSession(request: NextRequest) {
  const aliasTarget = AUTH_ALIAS_REDIRECTS[request.nextUrl.pathname.toLowerCase()];
  if (aliasTarget) {
    const aliasUrl = new URL(aliasTarget, request.url);
    request.nextUrl.searchParams.forEach((value, key) => {
      aliasUrl.searchParams.set(key, value);
    });
    return NextResponse.redirect(aliasUrl);
  }

  // If Supabase OAuth or email confirmation falls back to `/?code=...`,
  // forward seamlessly to `/auth/callback` so the session is exchanged.
  if (
    request.nextUrl.pathname === "/" &&
    request.nextUrl.searchParams.has("code")
  ) {
    const callbackUrl = new URL("/auth/callback", request.url);
    request.nextUrl.searchParams.forEach((value, key) => {
      callbackUrl.searchParams.set(key, value);
    });
    return NextResponse.redirect(callbackUrl);
  }

  let response = NextResponse.next({ request });
  const refreshedCookies: CookieToSet[] = [];

  const { url, anonKey, configured } = getSupabaseEnv();
  if (!configured) {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }: CookieToSet) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }: CookieToSet) => {
          const mergedOptions: CookieOptions = {
            ...options,
            sameSite: options?.sameSite ?? "lax",
            path: options?.path ?? "/",
            secure:
              options?.secure ?? process.env.NODE_ENV === "production",
          };
          refreshedCookies.push({ name, value, options: mergedOptions });
          response.cookies.set(name, value, mergedOptions);
        });
      },
    },
  });

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { pathname, searchParams } = request.nextUrl;
    const isUpdatingOnboarding =
      (pathname === "/doctor/onboarding" ||
        pathname === "/hospital/onboarding") &&
      searchParams.get("update") === "1";

    if (
      user &&
      AUTH_GATE_PATHS.has(pathname) &&
      !isUpdatingOnboarding &&
      searchParams.get("status") !== "suspended"
    ) {
      const [{ data: profile }, { data: roleRows }] = await Promise.all([
        supabase
          .from("user_profiles")
          .select("full_name, email, is_active")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .is("revoked_at", null),
      ]);

      const roles: AppRole[] =
        roleRows && roleRows.length > 0
          ? roleRows.map((r) => r.role as AppRole)
          : ["patient"];

      const actor: AuthenticatedActor = {
        userId: user.id,
        email: profile?.email ?? user.email ?? "",
        fullName: profile?.full_name ?? "Eleehia Member",
        roles,
        accountStatus:
          profile && profile.is_active === false ? "suspended" : "active",
        organisations: [],
      };

      const redirectTarget = getAuthenticatedAuthPageRedirect({
        actor,
        pathname,
        next: searchParams.get("next"),
        status: searchParams.get("status"),
      });

      if (redirectTarget) {
        const redirectResponse = NextResponse.redirect(
          new URL(redirectTarget, request.url)
        );
        refreshedCookies.forEach(({ name, value, options }) =>
          redirectResponse.cookies.set(name, value, options)
        );
        return redirectResponse;
      }
    }
  } catch {
    // Do not break navigation on transient auth refresh network errors
  }

  return response;
}
