"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolvePostAuthDestination } from "@/lib/security/auth-routing";
import type { AppRole } from "@/types/domain";
import {
  AUTH_INPUT_CLASS,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth/auth-form-controls";
import { ToggleSwitch } from "@/components/ui/toggle-switch";

function LoginFormInner() {
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const statusNotice =
    searchParams.get("status") === "suspended"
      ? "This account is currently suspended. Please contact Eleehia support."
      : searchParams.get("access") === "denied"
        ? "You were redirected because that workspace requires a different role."
        : searchParams.get("error") === "auth_callback_failed"
          ? "That verification or recovery link has expired. Please sign in or request a new link."
          : searchParams.get("reset") === "success"
            ? "Your password has been updated. Sign in with your new password."
            : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured.");
      setLoading(false);
      return;
    }

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setLoading(false);
      setError(authError.message);
      return;
    }

    let roles: AppRole[] = ["patient"];
    let fallbackHome = "/patient";
    try {
      const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
      if (sessionRes.ok) {
        const sessionData = (await sessionRes.json()) as {
          authenticated?: boolean;
          roles?: AppRole[];
          homeRoute?: string;
        };
        if (sessionData.authenticated) {
          if (Array.isArray(sessionData.roles) && sessionData.roles.length > 0) {
            roles = sessionData.roles;
          }
          if (sessionData.homeRoute) {
            fallbackHome = sessionData.homeRoute;
          }
        }
      }
    } catch {
      // Fall back safely to default patient route
    }

    const destination = resolvePostAuthDestination({
      next: searchParams.get("next"),
      roles,
      fallback: fallbackHome,
    });

    window.location.assign(destination);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950 sm:text-[34px]">
          Welcome Back
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Enter your email and password to access your Eleehia account
        </p>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-slate-700"
          >
            Password
          </label>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={setPassword}
            placeholder="Enter your password"
            autoComplete="current-password"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2">
            <ToggleSwitch
              id="login-remember"
              size="sm"
              checked={rememberMe}
              onChange={setRememberMe}
              ariaLabel="Remember me on this device"
            />
            <label
              htmlFor="login-remember"
              className="cursor-pointer text-xs text-slate-600 select-none"
            >
              Remember me
            </label>
          </div>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-slate-700 transition-colors hover:text-[#2E6B4E] hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
          >
            {loading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </button>

          <GoogleAuthButton
            nextPath={searchParams.get("next") || "/patient"}
            label="Sign In with Google"
            onError={setError}
          />
        </div>
      </form>

      <div className="space-y-2.5 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
        <p>
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#1D4E38] hover:underline"
          >
            Sign Up
          </Link>
        </p>
        <p className="text-[11px] text-slate-500">
          Provider or staff?{" "}
          <Link
            href="/doctor/onboarding"
            className="font-medium text-slate-700 hover:text-[#2E6B4E] hover:underline"
          >
            Clinicians
          </Link>{" "}
          ·{" "}
          <Link
            href="/hospital/onboarding"
            className="font-medium text-slate-700 hover:text-[#2E6B4E] hover:underline"
          >
            Facilities
          </Link>{" "}
          ·{" "}
          <Link
            href="/invite/accept"
            className="font-medium text-slate-700 hover:text-[#2E6B4E] hover:underline"
          >
            Accept Invite
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-12 text-center text-xs text-slate-500">
          Loading sign-in form...
        </div>
      }
    >
      <LoginFormInner />
    </React.Suspense>
  );
}
