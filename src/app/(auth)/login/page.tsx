"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolvePostAuthDestination } from "@/lib/security/auth-routing";
import type { AppRole } from "@/types/domain";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function LoginFormInner() {
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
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
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Patient Portal
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          Sign in to Eleehia
        </CardTitle>
        <CardDescription className="text-pretty text-sm text-slate-600">
          Access your personal health records, lab results, prescriptions, and
          family care safely.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {statusNotice && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-slate-700">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="password" className="text-xs font-semibold text-slate-700">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-[#2E6B4E] hover:text-[#1D4E38] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-10 pl-9"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" className="h-10 w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          <p>
            New to Eleehia?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[#1D4E38] hover:underline"
            >
              Create a personal account
            </Link>
          </p>
          <p className="text-[11px] text-slate-500">
            Healthcare provider?{" "}
            <Link
              href="/doctor/onboarding"
              className="font-medium text-slate-800 underline underline-offset-2 hover:text-[#1D4E38]"
            >
              Doctor portal
            </Link>{" "}
            ·{" "}
            <Link
              href="/hospital/onboarding"
              className="font-medium text-slate-800 underline underline-offset-2 hover:text-[#1D4E38]"
            >
              Hospital portal
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <Card className="border-slate-200/90 p-6 text-center text-xs text-slate-500">
          Loading sign-in...
        </Card>
      }
    >
      <LoginFormInner />
    </React.Suspense>
  );
}
