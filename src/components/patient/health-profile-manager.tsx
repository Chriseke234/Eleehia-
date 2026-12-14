"use client";

import * as React from "react";
import { CheckCircle2, Lock, Plus, ShieldAlert, X } from "lucide-react";
import {
  BLOOD_GROUP_VALUES,
  GENOTYPE_VALUES,
} from "@/modules/health-records/constants";
import type {
  BreastfeedingStatus,
  BudgetPreference,
  PregnancyStatus,
  ProgressivePatientProfile,
} from "@/modules/health-records/patient-profile";
import { NIGERIAN_STATES } from "@/lib/constants/nigeria-states";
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
import { ToggleSwitch } from "@/components/ui/toggle-switch";

function TagListEditor({
  label,
  placeholder,
  items,
  onChange,
}: {
  label: string;
  placeholder: string;
  items: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = React.useState("");

  function handleAdd() {
    const clean = draft.trim();
    if (!clean) return;
    if (!items.includes(clean)) {
      onChange([...items, clean]);
    }
    setDraft("");
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </Button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE]/70 px-2.5 py-1 text-xs font-medium text-[#1D4E38]"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((x) => x !== item))}
                aria-label={`Remove ${item}`}
                className="text-[#2E6B4E] hover:text-slate-950 cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function HealthProfileManager({
  initialProfile,
}: {
  initialProfile: ProgressivePatientProfile;
}) {
  const [profile, setProfile] = React.useState(initialProfile);
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    setError(null);

    try {
      const res = await fetch("/api/patient/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateOfBirth: profile.dateOfBirth || null,
          sexAtBirth: profile.sexAtBirth || null,
          genderIdentity: profile.genderIdentity || null,
          relevantAnatomyNotes: profile.relevantAnatomyNotes || null,
          bloodGroup: profile.bloodGroup || null,
          genotype: profile.genotype || null,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          chronicConditions: profile.chronicConditions,
          previousSurgeries: profile.previousSurgeries,
          familyMedicalHistory: profile.familyMedicalHistory,
          pregnancyStatus: profile.pregnancyStatus,
          breastfeedingStatus: profile.breastfeedingStatus,
          preferredCity: profile.preferredCity || null,
          preferredState: profile.preferredState || null,
          budgetPreference: profile.budgetPreference,
          aiPersonalisationEnabled: profile.aiPersonalisationEnabled,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save your health profile.");
        return;
      }

      if (data.profile) {
        setProfile(data.profile as ProgressivePatientProfile);
      }
      setSavedNotice("Your health profile has been updated privately.");
    } catch {
      setError("Network error while saving your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Privacy & Personalisation Control */}
      <Card className="border-[#C6DFD2] bg-[#EAF3EE]/40">
        <CardContent className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-3.5 max-w-xl">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2E6B4E] ring-1 ring-[#C6DFD2]">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Health Guide personalisation
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                All fields below are optional. When enabled, saved details tailor
                Health Guide explanations and facility matches.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-[#C6DFD2]/90 bg-white px-4 py-3 shadow-2xs sm:justify-start">
            <label
              htmlFor="personalise-health-guide-toggle"
              className="cursor-pointer text-xs font-semibold text-slate-800 select-none"
            >
              Personalise Health Guide answers
            </label>
            <ToggleSwitch
              id="personalise-health-guide-toggle"
              checked={profile.aiPersonalisationEnabled}
              onChange={(checked) =>
                setProfile((p) => ({
                  ...p,
                  aiPersonalisationEnabled: checked,
                }))
              }
              ariaLabel="Personalise Health Guide answers"
            />
          </div>
        </CardContent>
      </Card>

      {/* A. Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic Information</CardTitle>
          <CardDescription>
            Core details that help tailor age- and context-appropriate health
            guidance. Biological sex is never used to assume anatomy or
            reproductive status.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Date of Birth
            </label>
            <Input
              type="date"
              value={profile.dateOfBirth ?? ""}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  dateOfBirth: e.target.value || null,
                }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Biological Sex
            </label>
            <SelectDropdown
              ariaLabel="Biological sex"
              value={profile.sexAtBirth ?? ""}
              onChange={(v) =>
                setProfile((p) => ({ ...p, sexAtBirth: v || null }))
              }
              placeholder="Not specified"
              options={[
                { value: "female", label: "Female" },
                { value: "male", label: "Male" },
                { value: "intersex", label: "Intersex" },
                { value: "prefer_not_to_say", label: "Prefer not to say" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Gender Identity (Optional)
            </label>
            <Input
              value={profile.genderIdentity ?? ""}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  genderIdentity: e.target.value || null,
                }))
              }
              placeholder="Optional"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Blood Group
            </label>
            <SelectDropdown
              ariaLabel="Blood group"
              value={profile.bloodGroup ?? "unknown"}
              onChange={(v) =>
                setProfile((p) => ({ ...p, bloodGroup: v || null }))
              }
              options={BLOOD_GROUP_VALUES.map((bg) => ({
                value: bg,
                label: bg === "unknown" ? "Not known" : bg,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Genotype
            </label>
            <SelectDropdown
              ariaLabel="Genotype"
              value={profile.genotype ?? "unknown"}
              onChange={(v) =>
                setProfile((p) => ({ ...p, genotype: v || null }))
              }
              options={GENOTYPE_VALUES.map((g) => ({
                value: g,
                label: g === "unknown" ? "Not known" : g,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Relevant Anatomy Notes (Optional)
            </label>
            <Input
              value={profile.relevantAnatomyNotes ?? ""}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  relevantAnatomyNotes: e.target.value || null,
                }))
              }
              placeholder="Only if clinically helpful"
            />
          </div>
        </CardContent>
      </Card>

      {/* B. Health & Biometrics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Health History &amp; Biometrics</CardTitle>
          <CardDescription>
            Share existing conditions, surgeries, or family history so Eleehia
            avoids generic answers and checks relevant safety considerations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Height (cm)
              </label>
              <Input
                type="number"
                min={30}
                max={280}
                step="0.5"
                value={profile.heightCm ?? ""}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    heightCm: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder="e.g. 170"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Weight (kg)
              </label>
              <Input
                type="number"
                min={1}
                max={450}
                step="0.5"
                value={profile.weightKg ?? ""}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    weightKg: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder="e.g. 68"
              />
            </div>
          </div>

          <TagListEditor
            label="Existing Medical Conditions"
            placeholder="e.g. Hypertension, Asthma, Type 2 Diabetes"
            items={profile.chronicConditions}
            onChange={(chronicConditions) =>
              setProfile((p) => ({ ...p, chronicConditions }))
            }
          />

          <TagListEditor
            label="Previous Surgeries or Procedures"
            placeholder="e.g. Appendectomy (2021), C-section"
            items={profile.previousSurgeries}
            onChange={(previousSurgeries) =>
              setProfile((p) => ({ ...p, previousSurgeries }))
            }
          />

          <TagListEditor
            label="Relevant Family Medical History"
            placeholder="e.g. Diabetes (parent), Hypertension"
            items={profile.familyMedicalHistory}
            onChange={(familyMedicalHistory) =>
              setProfile((p) => ({ ...p, familyMedicalHistory }))
            }
          />

          {(profile.allergies.length > 0 ||
            profile.currentMedications.length > 0) && (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-[#FAFBF9] p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Recorded Allergies
                </p>
                <p className="text-xs text-slate-700">
                  {profile.allergies.length > 0
                    ? profile.allergies.join(", ")
                    : "None recorded"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Active Medications
                </p>
                <p className="text-xs text-slate-700">
                  {profile.currentMedications.length > 0
                    ? profile.currentMedications.join(", ")
                    : "None recorded"}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* C. Additional Context & Care Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Additional Health Context &amp; Care Preferences
          </CardTitle>
          <CardDescription>
            Optional reproductive context and preferred location/budget for
            verified hospital recommendations.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Pregnancy Status
            </label>
            <SelectDropdown
              ariaLabel="Pregnancy status"
              value={profile.pregnancyStatus}
              onChange={(v) =>
                setProfile((p) => ({
                  ...p,
                  pregnancyStatus: v as PregnancyStatus,
                }))
              }
              options={[
                { value: "not_specified", label: "Not specified" },
                { value: "not_pregnant", label: "Not pregnant" },
                { value: "pregnant", label: "Currently pregnant" },
                { value: "trying_to_conceive", label: "Trying to conceive" },
                { value: "postpartum", label: "Postpartum" },
                { value: "not_applicable", label: "Not applicable" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Breastfeeding Status
            </label>
            <SelectDropdown
              ariaLabel="Breastfeeding status"
              value={profile.breastfeedingStatus}
              onChange={(v) =>
                setProfile((p) => ({
                  ...p,
                  breastfeedingStatus: v as BreastfeedingStatus,
                }))
              }
              options={[
                { value: "not_specified", label: "Not specified" },
                { value: "yes", label: "Currently breastfeeding" },
                { value: "no", label: "Not breastfeeding" },
                { value: "not_applicable", label: "Not applicable" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Preferred City
            </label>
            <Input
              value={profile.preferredCity ?? ""}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  preferredCity: e.target.value || null,
                }))
              }
              placeholder="e.g. Lagos, Abuja, Port Harcourt"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Preferred State
            </label>
            <SelectDropdown
              ariaLabel="Preferred state"
              value={profile.preferredState ?? ""}
              onChange={(v) =>
                setProfile((p) => ({
                  ...p,
                  preferredState: v || null,
                }))
              }
              options={[
                { value: "", label: "Select state (optional)" },
                ...NIGERIAN_STATES.map((state) => ({
                  value: state,
                  label: state,
                })),
              ]}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">
              Consultation Budget Preference
            </label>
            <SelectDropdown
              ariaLabel="Consultation budget preference"
              value={profile.budgetPreference}
              onChange={(v) =>
                setProfile((p) => ({
                  ...p,
                  budgetPreference: v as BudgetPreference,
                }))
              }
              options={[
                { value: "any", label: "No specific budget filter" },
                {
                  value: "budget_friendly",
                  label: "Prioritise lower-cost consultations",
                },
                { value: "mid_range", label: "Balanced mid-range options" },
                { value: "premium", label: "Specialist / tertiary centres" },
              ]}
            />
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-3 text-xs font-medium text-[#1D4E38]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="bg-[#2E6B4E] hover:bg-[#24553E]"
        >
          {saving ? "Saving Profile..." : "Save Health Profile"}
        </Button>
      </div>
    </form>
  );
}
