"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolvePostAuthDestination } from "@/lib/security/auth-routing";
import {
  AUTH_INPUT_CLASS,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth/auth-form-controls";

/**
 * Patient registration flow.
 * Strictly creates a patient account only — practitioners and facilities
 * register through their dedicated verification onboarding portals.
 */
function SignupFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const safeNext = resolvePostAuthDestination({
    next: nextParam,
    roles: ["patient"],
    fallback: "/patient",
  });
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
      router.push(safeNext);
      return;
    }

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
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
        window.location.assign(safeNext);
        return;
      }

      setLoading(false);
      setStatusMessage(
        "Your personal health account is ready. Check your email inbox to confirm your address — the link will sign you in automatically."
      );
    } catch {
      setLoading(false);
      setError(
        "Unable to reach the registration service. Please check your internet connection and try again."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950 sm:text-[34px]">
          Create Your Account
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Keep your records, lab reports, and family care private and in one
          place
        </p>
      </div>

      <form onSubmit={handleSignup} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="signup-name"
            className="block text-xs font-semibold text-slate-700"
          >
            Full Name
          </label>
          <input
            id="signup-name"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Amara Okafor"
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signup-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Email
          </label>
          <input
            id="signup-email"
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
            htmlFor="signup-password"
            className="block text-xs font-semibold text-slate-700"
          >
            Password
          </label>
          <PasswordInput
            id="signup-password"
            value={password}
            onChange={setPassword}
            minLength={8}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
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

        {statusMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE] p-3 text-xs text-[#1D4E38]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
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
            <span>{loading ? "Creating account..." : "Create Account"}</span>
          </button>

          <GoogleAuthButton
            nextPath={safeNext}
            label="Sign Up with Google"
            onError={setError}
          />
        </div>
      </form>

      <div className="space-y-2.5 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
        <p>
          Already have an account?{" "}
          <Link
            href={
              nextParam
                ? `/login?next=${encodeURIComponent(nextParam)}`
                : "/login"
            }
            className="font-semibold text-[#1D4E38] hover:underline"
          >
            Sign In
          </Link>
        </p>
        <p className="text-[11px] text-slate-500">
          Healthcare provider?{" "}
          <Link
            href="/doctor/onboarding"
            className="font-medium text-slate-700 hover:text-[#2E6B4E] hover:underline"
          >
            Practitioner Portal
          </Link>{" "}
          ·{" "}
          <Link
            href="/hospital/onboarding"
            className="font-medium text-slate-700 hover:text-[#2E6B4E] hover:underline"
          >
            Facility Portal
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-12 text-center text-xs text-slate-500">
          Loading sign-up form...
        </div>
      }
    >
      <SignupFormInner />
    </React.Suspense>
  );
}
