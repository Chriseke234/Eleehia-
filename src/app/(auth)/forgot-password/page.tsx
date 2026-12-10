"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldAlert } from "lucide-react";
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
 * Password recovery request page.
 * Sends a Supabase password reset email pointing to /auth/callback?next=/reset-password
 * with non-enumerating confirmation messaging.
 */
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

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      }
    );

    setLoading(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSubmitted(true);
  }

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Account Recovery
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          Reset your password
        </CardTitle>
        <CardDescription className="text-pretty text-sm text-slate-600">
          Enter the email address linked to your Eleehia account and we will
          send you a secure link to choose a new password.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4E38] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="recovery-email"
                className="text-xs font-semibold text-slate-700"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <Input
                  id="recovery-email"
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
              {loading ? "Sending reset link..." : "Send reset link"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1D4E38]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
