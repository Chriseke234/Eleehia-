"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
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
 * Dedicated Doctor Portal Entry & Independent Registration (Revision 1.1 Section 3.2 & 5.1).
 * Supports existing verified doctors signing into /doctor and new independent
 * doctors submitting their credentials for verification.
 */
export default function DoctorOnboardingPage() {
  const [mode, setMode] = React.useState<"signin" | "register">("signin");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [specialty, setSpecialty] = React.useState("");
  const [licenseNumber, setLicenseNumber] = React.useState("");
  const [practiceName, setPracticeName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured.");
      setLoading(false);
      return;
    }

    if (mode === "signin") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setLoading(false);
        setError(signInError.message);
        return;
      }
      window.location.assign("/doctor");
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/doctor`,
        data: {
          full_name: fullName.trim(),
          onboarding_track: "independent_doctor",
          specialty,
          license_number: licenseNumber,
          practice_name: practiceName,
        },
      },
    });

    if (signUpError) {
      setLoading(false);
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      window.location.assign("/doctor");
      return;
    }

    setLoading(false);
    setStatusMessage(
      "Application received. Confirm your email address, and our verification desk will review your medical credentials before activating your independent doctor workspace."
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
          Doctor Portal
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          {mode === "signin"
            ? "Sign in to Doctor Desk"
            : "Register as an independent doctor"}
        </CardTitle>
        <CardDescription>
          {mode === "signin"
            ? "Access your authorised patients, consultations, hospital affiliations, and earnings."
            : "Practice independently or accept hospital affiliations after credential verification."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
              setStatusMessage(null);
            }}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
              mode === "signin"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Doctor Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
              setStatusMessage(null);
            }}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Apply Independently
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="doc-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Full name (with title)
                </label>
                <Input
                  id="doc-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. Chinedu Eze"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="doc-specialty"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Specialisation
                  </label>
                  <Input
                    id="doc-specialty"
                    required
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="e.g. Internal Medicine"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="doc-license"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Medical licence number
                  </label>
                  <Input
                    id="doc-license"
                    required
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="e.g. MDCN/R/48219"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="doc-practice"
                  className="text-xs font-semibold text-slate-700"
                >
                  Independent practice name (optional)
                </label>
                <Input
                  id="doc-practice"
                  value={practiceName}
                  onChange={(e) => setPracticeName(e.target.value)}
                  placeholder="e.g. Victoria Island Heart Clinic"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label
              htmlFor="doc-email"
              className="text-xs font-semibold text-slate-700"
            >
              Professional email
            </label>
            <Input
              id="doc-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="doctor@practice.ng"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="doc-password"
              className="text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Input
              id="doc-password"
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
            {loading
              ? "Please wait..."
              : mode === "signin"
                ? "Sign in to Doctor Desk"
                : "Submit doctor application"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Looking for your personal patient account?{" "}
          <Link href="/login" className="font-semibold text-[#1D4E38] hover:underline">
            Patient sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
