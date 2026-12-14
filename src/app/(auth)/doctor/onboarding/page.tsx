"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Paperclip,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getCadreConfig,
  getSpecialtiesByCategory,
  PRACTITIONER_CATEGORIES,
  type PractitionerCategoryId,
} from "@/modules/professionals/cadres";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectDropdown } from "@/components/ui/select-dropdown";

const ACCEPTED_CREDENTIAL_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];
const MAX_CREDENTIAL_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Multi-Category Healthcare Professional Portal Entry & Registration.
 * Supports all 10 practitioner categories & 80+ specialties, dynamically
 * mapping each specialty to its licensed cadre, regulatory council, and
 * scope-of-practice permissions.
 */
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
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${selectedCadre.defaultWorkspacePath}`,
        data: {
          full_name: fullName.trim(),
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
      `Application received for ${selectedSpecialtyObj?.label ?? specialty} (${selectedCadre.regulatoryBody}). Confirm your email address, and our verification desk will review your licence and qualification before activating your workspace.`
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
          Healthcare Professionals
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          {mode === "signin"
            ? "Sign in to Clinician Desk"
            : "Register as a healthcare practitioner"}
        </CardTitle>
        <CardDescription>
          {mode === "signin"
            ? "Access your consented patients, clinical notes, hospital affiliations, and earnings."
            : "Open to doctors, specialists, nurses, midwives, dentists, pharmacists, lab scientists, and allied health practitioners."}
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
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "signin"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Clinician Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
              setStatusMessage(null);
            }}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Apply as Practitioner
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Main Category
                  </label>
                  <SelectDropdown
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
                  <label className="text-xs font-semibold text-slate-700">
                    Specialty / Role
                  </label>
                  <SelectDropdown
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

              <div className="flex items-start gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/45 px-3 py-2.5 text-[11px] text-[#1D4E38]">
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
                    className="text-xs font-semibold text-slate-700"
                  >
                    Full name (with title)
                  </label>
                  <Input
                    id="doc-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Dr. Chinedu Eze or RN Amina Yusuf"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="doc-qualification"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Medical / Professional Qualification
                  </label>
                  <Input
                    id="doc-qualification"
                    required
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder={selectedCadre.qualificationPlaceholder}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="doc-license"
                    className="text-xs font-semibold text-slate-700"
                  >
                    {selectedCadre.regulatoryBody} Licence Number
                  </label>
                  <Input
                    id="doc-license"
                    required
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder={selectedCadre.licensePlaceholder}
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="doc-practice"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Place of Practice
                  </label>
                  <Input
                    id="doc-practice"
                    required
                    value={practiceName}
                    onChange={(e) => setPracticeName(e.target.value)}
                    placeholder="Hospital, clinic, or independent practice"
                  />
                </div>
              </div>

              {/* Practising Licence / Verification Document */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Practising Licence / Certificate (PDF or Photo)
                </label>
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
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#FAFBF9] px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:border-[#2E6B4E] hover:bg-[#EAF3EE]/35 hover:text-[#1D4E38] cursor-pointer"
                  >
                    <Paperclip className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                    Attach {selectedCadre.regulatoryBody} annual practising licence (optional now, required for verification)
                  </button>
                )}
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
              placeholder="clinician@practice.ng"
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
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {statusMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE] p-3 text-xs text-[#1D4E38]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "signin"
                ? "Sign in to Clinician Desk"
                : `Submit ${selectedCadre.regulatoryBody} application`}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Onboarding a hospital, lab, or pharmacy?{" "}
          <Link
            href="/hospital/onboarding"
            className="font-semibold text-[#1D4E38] hover:underline"
          >
            Register a facility
          </Link>{" "}
          ·{" "}
          <Link href="/login" className="font-semibold text-[#1D4E38] hover:underline">
            Patient sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
