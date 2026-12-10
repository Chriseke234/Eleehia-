"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ShieldAlert,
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
 * Dedicated Hospital Portal Entry & Institutional Onboarding (Revision 1.1 Section 3.2 & 3.4).
 * Tracks institutional verification and subscription selection separately.
 */
export default function HospitalOnboardingPage() {
  const [mode, setMode] = React.useState<"signin" | "apply">("signin");
  const [hospitalName, setHospitalName] = React.useState("");
  const [representativeName, setRepresentativeName] = React.useState("");
  const [registrationNumber, setRegistrationNumber] = React.useState("");
  const [city, setCity] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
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
      window.location.assign("/hospital");
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/hospital`,
        data: {
          full_name: representativeName.trim(),
          onboarding_track: "hospital_institution",
          hospital_name: hospitalName,
          registration_number: registrationNumber,
          city,
        },
      },
    });

    if (signUpError) {
      setLoading(false);
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      window.location.assign("/hospital");
      return;
    }

    setLoading(false);
    setStatusMessage(
      "Hospital application submitted. Confirm your email address; our team will verify your facility credentials and activate your isolated hospital workspace and subscription plan."
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          Hospital Portal
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          {mode === "signin"
            ? "Sign in to Hospital Workspace"
            : "Apply to onboard your hospital"}
        </CardTitle>
        <CardDescription>
          {mode === "signin"
            ? "Manage departments, staff, doctor affiliations, patient visits, subscriptions, and settlements."
            : "Each verified hospital receives an isolated workspace with configurable subscription plans."}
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
            Hospital Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("apply");
              setError(null);
              setStatusMessage(null);
            }}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
              mode === "apply"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Register Facility
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "apply" && (
            <>
              <div className="space-y-1">
                <label
                  htmlFor="hosp-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Hospital or clinic name
                </label>
                <Input
                  id="hosp-name"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g. Cedarcrest Specialist Hospital"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="hosp-rep"
                  className="text-xs font-semibold text-slate-700"
                >
                  Owner or authorised representative
                </label>
                <Input
                  id="hosp-rep"
                  required
                  value={representativeName}
                  onChange={(e) => setRepresentativeName(e.target.value)}
                  placeholder="e.g. Dr. Folake Adeyemi"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="hosp-reg"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Facility registration ID
                  </label>
                  <Input
                    id="hosp-reg"
                    required
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="e.g. HEFAMAA/2025/8841"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="hosp-city"
                    className="text-xs font-semibold text-slate-700"
                  >
                    City & State
                  </label>
                  <Input
                    id="hosp-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Lagos"
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1">
            <label
              htmlFor="hosp-email"
              className="text-xs font-semibold text-slate-700"
            >
              Institutional email
            </label>
            <Input
              id="hosp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hospital.ng"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="hosp-password"
              className="text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Input
              id="hosp-password"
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
                ? "Sign in to Hospital Portal"
                : "Submit hospital application"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Are you a patient?{" "}
          <Link href="/login" className="font-semibold text-[#1D4E38] hover:underline">
            Patient sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
