"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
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
 * Patient registration flow (Revision 1.1 Section 3.2 & 3.4).
 * Strictly creates a patient account only — doctors and hospitals must
 * register through their dedicated verification onboarding portals, and
 * administrators are provisioned internally only.
 */
export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      router.push("/patient");
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/patient`,
        data: {
          full_name: fullName.trim(),
          requested_role: "patient",
        },
      },
    });

    if (signUpError) {
      setLoading(false);
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      window.location.assign("/patient");
      return;
    }

    setLoading(false);
    setStatusMessage(
      "Your personal health account is ready. Please check your email inbox to confirm your address — the link will sign you in automatically."
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Personal Health Account
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          Create your personal health account
        </CardTitle>
        <CardDescription>
          Keep your records, lab reports, prescriptions, and family care private
          and under your control.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSignup} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="fullName"
              className="text-xs font-semibold text-slate-700"
            >
              Full name
            </label>
            <Input
              id="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Amara Okafor"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="text-xs font-semibold text-slate-700"
            >
              Email address
            </label>
            <Input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-password"
              className="text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Input
              id="signup-password"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {statusMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE] p-3 text-xs text-[#1D4E38]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create personal account"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          <p>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#1D4E38] hover:underline"
            >
              Sign in
            </Link>
          </p>
          <p className="text-[11px] text-slate-500">
            Are you a healthcare provider?{" "}
            <Link
              href="/doctor/onboarding"
              className="font-medium text-slate-800 underline underline-offset-2"
            >
              Doctor portal
            </Link>{" "}
            ·{" "}
            <Link
              href="/hospital/onboarding"
              className="font-medium text-slate-800 underline underline-offset-2"
            >
              Hospital portal
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
