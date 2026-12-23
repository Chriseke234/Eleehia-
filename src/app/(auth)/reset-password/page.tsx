"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PasswordInput } from "@/components/auth/auth-form-controls";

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

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setLoading(false);
        setError(updateError.message);
        return;
      }
    } catch {
      setLoading(false);
      setError(
        "Unable to update your password right now. Please check your connection and try again."
      );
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
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Choose New Password
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Enter a strong new password (minimum 8 characters) to secure your
          account
        </p>
      </div>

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
              className="block text-xs font-semibold text-slate-700"
            >
              New Password
            </label>
            <PasswordInput
              id="new-password"
              value={password}
              onChange={setPassword}
              minLength={8}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Confirm New Password
            </label>
            <PasswordInput
              id="confirm-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              minLength={8}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
            />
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

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
          >
            {loading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{loading ? "Updating password..." : "Save New Password"}</span>
          </button>

          <div className="border-t border-slate-100 pt-4 text-center">
            <Link
              href="/login"
              className="text-xs font-medium text-slate-600 hover:text-[#1D4E38]"
            >
              Return to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
