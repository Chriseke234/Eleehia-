"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pill,
  Search,
  ShieldAlert,
} from "lucide-react";
import type {
  AuthorisedPatientSummary,
  IssuedPrescription,
} from "@/modules/clinical/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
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
import { PatientChartRail } from "@/components/professional/patient-chart-rail";

interface PrescriptionsDeskProps {
  patients: AuthorisedPatientSummary[];
  initialPrescriptions: IssuedPrescription[];
  canPrescribe?: boolean;
  cadreLabel?: string;
}

const FREQUENCY_OPTIONS = [
  { value: "Once daily (Morning)", label: "Once daily (Morning)" },
  { value: "Once daily (Night)", label: "Once daily (Night)" },
  { value: "Twice daily (Every 12 hours)", label: "Twice daily (Every 12 hours)" },
  { value: "Three times daily (Every 8 hours)", label: "Three times daily (Every 8 hours)" },
  { value: "As needed (PRN)", label: "As needed (PRN)" },
] as const;

/**
 * Audited E-Prescriptions Desk with prominent patient allergy safety alerts,
 * searchable patient selection, and filterable issued prescriptions ledger.
 */
export function PrescriptionsDesk({
  patients,
  initialPrescriptions,
  canPrescribe = true,
  cadreLabel = "Healthcare Professional",
}: PrescriptionsDeskProps) {
  const [selectedPatientId, setSelectedPatientId] = React.useState(
    patients[0]?.patientId ?? ""
  );
  const selectedPatient =
    patients.find((p) => p.patientId === selectedPatientId) ?? patients[0] ?? null;

  const [prescriptions, setPrescriptions] =
    React.useState<IssuedPrescription[]>(initialPrescriptions);
  const [rxQuery, setRxQuery] = React.useState("");

  const [medName, setMedName] = React.useState("");
  const [dosage, setDosage] = React.useState("");
  const [frequency, setFrequency] = React.useState("Once daily (Morning)");
  const [durationDays, setDurationDays] = React.useState("30");
  const [instructions, setInstructions] = React.useState("");
  const [rxLoading, setRxLoading] = React.useState(false);
  const [rxFeedback, setRxFeedback] = React.useState<string | null>(null);
  const [rxError, setRxError] = React.useState<string | null>(null);

  async function handleIssuePrescription(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient) return;
    setRxLoading(true);
    setRxFeedback(null);
    setRxError(null);
    try {
      const res = await fetch("/api/clinical/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatient.patientId,
          patientName: selectedPatient.fullName,
          medicationName: medName,
          dosage,
          frequency,
          durationDays: Number(durationDays),
          instructions,
          hasVerifiedConsent: selectedPatient.hasActiveConsent,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPrescriptions((prev) => [data as IssuedPrescription, ...prev]);
        setMedName("");
        setDosage("");
        setInstructions("");
        setRxFeedback("Prescription issued, audit-logged, and patient notified.");
      } else {
        setRxError(data.error || "Unable to issue prescription.");
      }
    } catch {
      setRxError("Network error while issuing prescription.");
    } finally {
      setRxLoading(false);
    }
  }

  const filteredRx = React.useMemo(() => {
    const q = rxQuery.trim().toLowerCase();
    if (!q) return prescriptions;
    return prescriptions.filter(
      (rx) =>
        rx.medicationName.toLowerCase().includes(q) ||
        rx.patientName.toLowerCase().includes(q)
    );
  }, [prescriptions, rxQuery]);

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
            <Pill className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            No consented patients available for prescribing
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            E-prescriptions require active patient consent. Once a patient
            shares access with you, select their chart here to issue audited
            prescriptions.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <PatientChartRail
        patients={patients}
        selectedPatientId={selectedPatient.patientId}
        onSelectPatient={setSelectedPatientId}
      />

      <div className="space-y-6 lg:col-span-8">
        {!canPrescribe ? (
          <Card className="border-amber-200/90 bg-amber-50/45">
            <CardContent className="flex items-start gap-3 p-5 text-xs text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Scope of Practice: Read-Only Medication View ({cadreLabel})
                </p>
                <p className="leading-relaxed">
                  Independent e-prescribing is restricted to licensed prescribing
                  clinicians (Medical Doctors and Dental Surgeons). You can
                  continue documenting clinical assessments, vitals, and care
                  plans under Visit Notes.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Pill className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Issue Audited E-Prescription
            </CardTitle>
            <CardDescription>
              Prescribing for{" "}
              <strong className="text-slate-900">
                {selectedPatient.fullName}
              </strong>{" "}
              <span className="clinical-mono text-xs">
                ({selectedPatient.eleehiaHealthId})
              </span>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {/* Clinical Safety: Prominent Allergy Check Before Prescribing */}
            {selectedPatient.allergies.length > 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Allergy Safety Check</p>
                  <p className="mt-0.5">
                    Patient has documented allergies to:{" "}
                    <strong>{selectedPatient.allergies.join(", ")}</strong>.
                    Confirm no cross-reactivity before issuing.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200/80 bg-[#FAFBF9] px-3.5 py-2 text-xs text-slate-600">
                No recorded drug allergies on file for this patient. Always
                confirm verbally during consultation.
              </div>
            )}

            <form onSubmit={handleIssuePrescription} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="rx-med-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Medication Name &amp; Strength
                </label>
                <Input
                  id="rx-med-name"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="e.g. Lisinopril 10mg"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="rx-dosage"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Dosage
                  </label>
                  <Input
                    id="rx-dosage"
                    required
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="1 tablet"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Frequency
                  </label>
                  <SelectDropdown
                    value={frequency}
                    onChange={setFrequency}
                    ariaLabel="Medication frequency"
                    options={FREQUENCY_OPTIONS}
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="rx-duration"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Duration (Days)
                  </label>
                  <Input
                    id="rx-duration"
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="rx-instructions"
                  className="text-xs font-semibold text-slate-700"
                >
                  Patient &amp; Pharmacist Instructions
                </label>
                <Input
                  id="rx-instructions"
                  required
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Take after breakfast; avoid NSAIDs."
                />
              </div>

              {rxError && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {rxError}
                </p>
              )}

              {rxFeedback && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#1D4E38]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
                  {rxFeedback}
                </p>
              )}

              <Button type="submit" disabled={rxLoading}>
                {rxLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {rxLoading ? "Issuing..." : "Issue Audited E-Prescription"}
              </Button>
            </form>
          </CardContent>
        </Card>
        )}

        {/* Searchable Issued Prescriptions Ledger */}
        <Card>
          <CardHeader className="flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Issued Prescriptions ({filteredRx.length})
              </CardTitle>
              <CardDescription>
                Audit-logged prescriptions synced to patients and pharmacies
              </CardDescription>
            </div>

            {prescriptions.length > 0 && (
              <div className="relative sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={rxQuery}
                  onChange={(e) => setRxQuery(e.target.value)}
                  placeholder="Filter medications..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                />
              </div>
            )}
          </CardHeader>

          <CardContent className="divide-y divide-slate-100 p-0">
            {filteredRx.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-slate-500">
                No prescriptions issued yet.
              </div>
            ) : (
              filteredRx.map((rx) => (
                <div
                  key={rx.id}
                  className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-xs sm:px-6"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-950">
                      {rx.medicationName}
                    </p>
                    <p className="text-slate-600">
                      {rx.patientName} · {rx.dosage} · {rx.frequency} (
                      {rx.durationDays}d)
                    </p>
                    <p className="clinical-mono text-[11px] text-slate-400">
                      {rx.authorName} · {formatClinicalDate(rx.issuedAt)}
                    </p>
                  </div>
                  <Badge variant="default" className="capitalize">
                    {rx.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
