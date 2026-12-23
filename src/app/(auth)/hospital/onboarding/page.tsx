"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  FACILITY_ONBOARDING_TYPES,
  type FacilityOnboardingType,
} from "@/modules/professionals/cadres";
import {
  AUTH_INPUT_CLASS,
  AuthSegmentedSwitch,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth/auth-form-controls";
import { SelectDropdown } from "@/components/ui/select-dropdown";

export default function HospitalOnboardingPage() {
  const [mode, setMode] = React.useState<"signin" | "apply">("signin");
  const [facilityType, setFacilityType] =
    React.useState<FacilityOnboardingType>("hospital");
  const [hospitalName, setHospitalName] = React.useState("");
  const [representativeName, setRepresentativeName] = React.useState("");
  const [registrationNumber, setRegistrationNumber] = React.useState("");
  const [city, setCity] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const selectedFacility =
    FACILITY_ONBOARDING_TYPES.find((f) => f.value === facilityType) ??
    FACILITY_ONBOARDING_TYPES[0];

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

    try {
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
        let destination = "/hospital";
        try {
          const res = await fetch("/api/auth/session", { cache: "no-store" });
          if (res.ok) {
            const sessionData = (await res.json()) as {
              authenticated?: boolean;
              accessibleWorkspaces?: string[];
              homeRoute?: string;
            };
            if (sessionData.authenticated) {
              if (sessionData.accessibleWorkspaces?.includes("hospital")) {
                destination = "/hospital";
              } else if (
                sessionData.accessibleWorkspaces?.includes("laboratory")
              ) {
                destination = "/laboratory";
              } else if (
                sessionData.accessibleWorkspaces?.includes("pharmacy")
              ) {
                destination = "/pharmacy";
              } else if (sessionData.homeRoute) {
                destination = sessionData.homeRoute;
              }
            }
          }
        } catch {
          // Default safely to /hospital
        }
        window.location.assign(destination);
        return;
      }

      const requestedRole =
        facilityType === "laboratory"
          ? "laboratory_admin"
          : facilityType === "pharmacy"
            ? "pharmacy_admin"
            : "hospital_admin";

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(selectedFacility.workspacePath)}`,
          data: {
            full_name: representativeName.trim(),
            requested_role: requestedRole,
            onboarding_track: `${facilityType}_institution`,
            org_type: facilityType,
            hospital_name: hospitalName.trim(),
            registration_number: registrationNumber.trim(),
            city: city.trim(),
          },
        },
      });

      if (signUpError) {
        setLoading(false);
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        window.location.assign(selectedFacility.workspacePath);
        return;
      }

      setLoading(false);
      setStatusMessage(
        `${selectedFacility.label} application submitted. Confirm your email address; our verification desk will review your accreditation and activate your isolated facility workspace.`
      );
    } catch {
      setLoading(false);
      setError(
        "Unable to reach the authentication service. Please check your internet connection and try again."
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5 text-center">
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          {mode === "signin" ? "Facility Sign In" : "Register Your Facility"}
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          {mode === "signin"
            ? "Manage departments, staff invitations, affiliations, and billing"
            : "Onboard a hospital, specialist clinic, diagnostic lab, or pharmacy"}
        </p>
      </div>

      <AuthSegmentedSwitch
        layoutGroup="facility-auth-mode"
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
          setStatusMessage(null);
        }}
        options={[
          { value: "signin", label: "Facility Sign In" },
          { value: "apply", label: "Register Facility" },
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "apply" && (
          <>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Facility Type
              </label>
              <SelectDropdown
                size="sm"
                value={facilityType}
                onChange={(v) => setFacilityType(v as FacilityOnboardingType)}
                ariaLabel="Select healthcare facility type"
                options={FACILITY_ONBOARDING_TYPES.map((f) => ({
                  value: f.value,
                  label: f.label,
                  description: f.description,
                }))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="hosp-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {selectedFacility.label} Name
                </label>
                <input
                  id="hosp-name"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder={`Cedarcrest ${selectedFacility.label}`}
                  className={AUTH_INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="hosp-rep"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Authorised Rep
                </label>
                <input
                  id="hosp-rep"
                  required
                  value={representativeName}
                  onChange={(e) => setRepresentativeName(e.target.value)}
                  placeholder="Dr. Folake Adeyemi"
                  className={AUTH_INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="hosp-reg"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Registration / Accreditation
                </label>
                <input
                  id="hosp-reg"
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder={selectedFacility.registrationPlaceholder}
                  className={AUTH_INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="hosp-city"
                  className="block text-xs font-semibold text-slate-700"
                >
                  City &amp; State
                </label>
                <input
                  id="hosp-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Lagos"
                  className={AUTH_INPUT_CLASS}
                />
              </div>
            </div>
          </>
        )}

        <div className="space-y-1">
          <label
            htmlFor="hosp-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Institutional Email
          </label>
          <input
            id="hosp-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@facility.ng"
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="hosp-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            {mode === "signin" && (
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-slate-600 hover:text-[#2E6B4E] hover:underline"
              >
                Forgot Password?
              </Link>
            )}
          </div>
          <PasswordInput
            id="hosp-password"
            value={password}
            onChange={setPassword}
            minLength={8}
            placeholder="Minimum 8 characters"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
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

        <div className="space-y-2.5">
          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
          >
            {loading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {loading
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign In to Facility Portal"
                  : `Submit ${selectedFacility.label} Application`}
            </span>
          </button>

          {mode === "signin" && (
            <>
              <GoogleAuthButton
                nextPath="/hospital"
                label="Sign In with Google"
                onError={setError}
              />
              <p className="text-center text-[11px] text-slate-500">
                Google sign-in still requires verified facility accreditation
                before hospital, lab, or pharmacy access is unlocked.
              </p>
            </>
          )}
        </div>
      </form>

      <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Individual practitioner?{" "}
        <Link
          href="/doctor/onboarding"
          className="font-semibold text-[#1D4E38] hover:underline"
        >
          Clinician Onboarding
        </Link>{" "}
        ·{" "}
        <Link
          href="/login"
          className="font-semibold text-slate-700 hover:underline"
        >
          Patient Sign In
        </Link>
      </p>
    </div>
  );
}
