"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

/**
 * Password update page reached via /auth/callback?next=/reset-password
 * after clicking a verified Supabase password recovery email link.
 */
export default function ResetPasswordPage() {
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter both fields.");
      return;
    }

    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured.");
      setLoading(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    if (updateError) {
      setLoading(false);
      setError(updateError.message);
      return;
    }

    setDone(true);

    let destination = "/patient";
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated?: boolean;
          homeRoute?: string;
        };
        if (data.authenticated && data.homeRoute) {
          destination = data.homeRoute;
        }
      }
    } catch {
      // Fallback to /patient
    }

    window.location.assign(destination);
  }

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Account Security
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          Choose a new password
        </CardTitle>
        <CardDescription className="text-pretty text-sm text-slate-600">
          Enter a strong new password (minimum 8 characters) to secure your
          Eleehia account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {done ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-3.5 text-xs text-[#1D4E38]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
            <span>Password updated. Redirecting you to your workspace...</span>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="text-xs font-semibold text-slate-700"
              >
                New password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-10 pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="text-xs font-semibold text-slate-700"
              >
                Confirm new password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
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
              {loading ? "Updating password..." : "Save new password"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="text-xs font-medium text-slate-600 hover:text-[#1D4E38]"
              >
                Return to sign in
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
