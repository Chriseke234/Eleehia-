"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Paperclip,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getCadreConfig,
  getSpecialtiesByCategory,
  PRACTITIONER_CATEGORIES,
  type PractitionerCategoryId,
} from "@/modules/professionals/cadres";
import {
  AUTH_INPUT_CLASS,
  AuthSegmentedSwitch,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth/auth-form-controls";
import { SelectDropdown } from "@/components/ui/select-dropdown";

const ACCEPTED_CREDENTIAL_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];
const MAX_CREDENTIAL_BYTES = 10 * 1024 * 1024;

export default function DoctorOnboardingPage() {
  const [mode, setMode] = React.useState<"signin" | "register">("signin");
  const [category, setCategory] =
    React.useState<PractitionerCategoryId>("medical_doctors");
  const categorySpecialties = React.useMemo(
    () => getSpecialtiesByCategory(category),
    [category]
  );
  const [specialty, setSpecialty] = React.useState<string>(
    categorySpecialties[0]?.value ?? "General Practice (GP)"
  );

  React.useEffect(() => {
    const first = categorySpecialties[0];
    if (first && !categorySpecialties.some((s) => s.value === specialty)) {
      setSpecialty(first.value);
    }
  }, [categorySpecialties, specialty]);

  const selectedSpecialtyObj =
    categorySpecialties.find((s) => s.value === specialty) ??
    categorySpecialties[0];
  const selectedCadre = getCadreConfig(selectedSpecialtyObj?.cadre);

  const [fullName, setFullName] = React.useState("");
  const [qualification, setQualification] = React.useState("");
  const [licenseNumber, setLicenseNumber] = React.useState("");
  const [practiceName, setPracticeName] = React.useState("");
  const [credentialFile, setCredentialFile] = React.useState<File | null>(null);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_CREDENTIAL_TYPES.includes(file.type)) {
      setError("Please attach your practising licence as a PDF, JPG, PNG, or WebP.");
      return;
    }
    if (file.size > MAX_CREDENTIAL_BYTES) {
      setError("Verification document must be smaller than 10 MB.");
      return;
    }
    setCredentialFile(file);
  }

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
        let destination = "/doctor";
        try {
          const res = await fetch("/api/auth/session", { cache: "no-store" });
          if (res.ok) {
            const sessionData = (await res.json()) as {
              authenticated?: boolean;
              accessibleWorkspaces?: string[];
              homeRoute?: string;
            };
            if (
              sessionData.authenticated &&
              !sessionData.accessibleWorkspaces?.includes("professional") &&
              sessionData.homeRoute
            ) {
              destination = sessionData.homeRoute;
            }
          }
        } catch {
          // Default safely to /doctor
        }
        window.location.assign(destination);
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(selectedCadre.defaultWorkspacePath)}`,
          data: {
            full_name: fullName.trim(),
            requested_role: "healthcare_professional",
            onboarding_track: "healthcare_professional",
            practitioner_category: category,
            profession_cadre: selectedCadre.id,
            specialty,
            qualification: qualification.trim(),
            regulatory_body: selectedCadre.regulatoryBody,
            can_prescribe: selectedCadre.canPrescribe,
            role_permissions: selectedCadre.permissions,
            license_number: licenseNumber.trim(),
            practice_name: practiceName.trim(),
            verification_document_name: credentialFile?.name ?? null,
          },
        },
      });

      if (signUpError) {
        setLoading(false);
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        window.location.assign(selectedCadre.defaultWorkspacePath);
        return;
      }

      setLoading(false);
      setStatusMessage(
        `Application received for ${selectedSpecialtyObj?.label ?? specialty} (${selectedCadre.regulatoryBody}). Confirm your email address, and our verification desk will review your licence before activating your workspace.`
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
          {mode === "signin" ? "Clinician Sign In" : "Practitioner Onboarding"}
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          {mode === "signin"
            ? "Access your consented patients, clinical notes, and affiliations"
            : "Open to doctors, nurses, midwives, dentists, pharmacists & allied health"}
        </p>
      </div>

      <AuthSegmentedSwitch
        layoutGroup="clinician-auth-mode"
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
          setStatusMessage(null);
        }}
        options={[
          { value: "signin", label: "Clinician Sign In" },
          { value: "register", label: "Apply as Practitioner" },
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "register" && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Main Category
                </label>
                <SelectDropdown
                  size="sm"
                  value={category}
                  onChange={(v) => setCategory(v as PractitionerCategoryId)}
                  ariaLabel="Select main practitioner category"
                  options={PRACTITIONER_CATEGORIES.map((c) => ({
                    value: c.id,
                    label: c.label,
                    description: c.description,
                  }))}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Specialty / Role
                </label>
                <SelectDropdown
                  size="sm"
                  value={specialty}
                  onChange={setSpecialty}
                  ariaLabel="Select specialty or role"
                  options={categorySpecialties.map((s) => ({
                    value: s.value,
                    label: s.label,
                  }))}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/45 px-3 py-2 text-[11px] text-[#1D4E38]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {selectedCadre.regulatoryBody} ({selectedCadre.regulatoryFullName})
                </p>
                <p className="mt-0.5 text-[#1D4E38]/90">
                  {selectedCadre.scopeSummary}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="doc-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="doc-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Chinedu Eze"
                  className={AUTH_INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="doc-qualification"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Qualification
                </label>
                <input
                  id="doc-qualification"
                  required
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder={selectedCadre.qualificationPlaceholder}
                  className={AUTH_INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="doc-license"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {selectedCadre.regulatoryBody} Licence No.
                </label>
                <input
                  id="doc-license"
                  required
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder={selectedCadre.licensePlaceholder}
                  className={AUTH_INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="doc-practice"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Place of Practice
                </label>
                <input
                  id="doc-practice"
                  required
                  value={practiceName}
                  onChange={(e) => setPracticeName(e.target.value)}
                  placeholder="Hospital or clinic"
                  className={AUTH_INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
              {credentialFile ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/40 px-3 py-2 text-xs">
                  <span className="flex min-w-0 items-center gap-2 text-slate-800">
                    <FileText className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
                    <span className="truncate font-medium">
                      {credentialFile.name}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCredentialFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    aria-label="Remove verification document"
                    className="text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#F6F7F6] px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:border-[#2E6B4E] hover:bg-[#EAF3EE]/35 hover:text-[#1D4E38] cursor-pointer"
                >
                  <Paperclip className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                  Attach {selectedCadre.regulatoryBody} practising licence (PDF or photo)
                </button>
              )}
            </div>
          </>
        )}

        <div className="space-y-1">
          <label
            htmlFor="doc-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Professional Email
          </label>
          <input
            id="doc-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="clinician@practice.ng"
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="doc-password"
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
            id="doc-password"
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
                  ? "Sign In to Clinician Desk"
                  : `Submit ${selectedCadre.regulatoryBody} Application`}
            </span>
          </button>

          {mode === "signin" && (
            <>
              <GoogleAuthButton
                nextPath="/doctor"
                label="Sign In with Google"
                onError={setError}
              />
              <p className="text-center text-[11px] text-slate-500">
                Google sign-in still requires verified {selectedCadre.regulatoryBody}{" "}
                or regulatory credentials before workspace access is unlocked.
              </p>
            </>
          )}
        </div>
      </form>

      <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Onboarding a facility?{" "}
        <Link
          href="/hospital/onboarding"
          className="font-semibold text-[#1D4E38] hover:underline"
        >
          Facility Portal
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
