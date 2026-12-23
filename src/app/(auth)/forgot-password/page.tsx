"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_INPUT_CLASS } from "@/components/auth/auth-form-controls";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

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

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
        }
      );

      setLoading(false);
      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSubmitted(true);
    } catch {
      setLoading(false);
      setError(
        "Unable to send the reset link right now. Please check your connection and try again."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Reset Password
        </h1>
        <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
          Enter the email linked to your account and we&apos;ll send a secure
          recovery link
        </p>
      </div>

      {submitted ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-3.5 text-xs leading-relaxed text-[#1D4E38]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
            <span>
              If an account exists for <strong>{email}</strong>, a password
              reset link has been sent. Open the link from your inbox to set a
              new password.
            </span>
          </div>
          <div className="text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4E38] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="recovery-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Email
            </label>
            <input
              id="recovery-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className={AUTH_INPUT_CLASS}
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
            <span>{loading ? "Sending reset link..." : "Send Reset Link"}</span>
          </button>

          <div className="border-t border-slate-100 pt-4 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1D4E38]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
