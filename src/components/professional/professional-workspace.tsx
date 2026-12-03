"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import type {
  AuthorisedPatientSummary,
  ClinicalConsultationNote,
  IssuedPrescription,
} from "@/modules/clinical/service";
import type { ClinicalAssistResponse } from "@/modules/ai/clinical-assist";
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
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

interface ProfessionalWorkspaceProps {
  patients: AuthorisedPatientSummary[];
  initialPrescriptions: IssuedPrescription[];
  initialConsultations: ClinicalConsultationNote[];
}

export function ProfessionalWorkspace({
  patients,
  initialPrescriptions,
  initialConsultations,
}: ProfessionalWorkspaceProps) {
  const [selectedPatientId, setSelectedPatientId] = React.useState(
    patients[0]?.patientId ?? ""
  );
  const selectedPatient =
    patients.find((p) => p.patientId === selectedPatientId) ?? patients[0] ?? null;

  // Consultation + Eleehia AI SOAP Assist state
  const [consultations, setConsultations] =
    React.useState<ClinicalConsultationNote[]>(initialConsultations);
  const [chiefComplaint, setChiefComplaint] = React.useState("");
  const [vitals, setVitals] = React.useState("BP 132/84 mmHg · HR 74 bpm · Temp 36.7°C");
  const [rawNotes, setRawNotes] = React.useState("");
  const [assessment, setAssessment] = React.useState("");
  const [plan, setPlan] = React.useState("");
  const [aiDraft, setAiDraft] = React.useState<ClinicalAssistResponse | null>(null);
  const [aiLoading, setAiLoading] = React.useState(false);
  const [savingNote, setSavingNote] = React.useState(false);
  const [noteStatus, setNoteStatus] = React.useState<string | null>(null);

  // Audited E-Prescription state
  const [prescriptions, setPrescriptions] =
    React.useState<IssuedPrescription[]>(initialPrescriptions);
  const [medName, setMedName] = React.useState("");
  const [dosage, setDosage] = React.useState("");
  const [frequency, setFrequency] = React.useState("Once daily (Morning)");
  const [durationDays, setDurationDays] = React.useState("30");
  const [instructions, setInstructions] = React.useState("");
  const [rxLoading, setRxLoading] = React.useState(false);
  const [rxFeedback, setRxFeedback] = React.useState<string | null>(null);

  async function handleGenerateSOAP() {
    if (!selectedPatient || !chiefComplaint.trim() || !rawNotes.trim()) return;
    setAiLoading(true);
    setNoteStatus(null);
    try {
      const res = await fetch("/api/ai/clinical-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: selectedPatient.fullName,
          chiefComplaint,
          rawNotes,
          vitals,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const draft = data as ClinicalAssistResponse;
        setAiDraft(draft);
        setAssessment(draft.soapSummary.assessmentDraft);
        setPlan(draft.soapSummary.planDraft);
      }
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSaveConsultation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient) return;
    setSavingNote(true);
    setNoteStatus(null);
    try {
      const res = await fetch("/api/clinical/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatient.patientId,
          patientName: selectedPatient.fullName,
          chiefComplaint,
          assessment,
          plan,
          vitals,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setConsultations((prev) => [data as ClinicalConsultationNote, ...prev]);
        setChiefComplaint("");
        setRawNotes("");
        setAssessment("");
        setPlan("");
        setAiDraft(null);
        setNoteStatus("Consultation note finalised and audit-logged.");
      } else {
        setNoteStatus(data.error || "Could not save consultation note.");
      }
    } finally {
      setSavingNote(false);
    }
  }

  async function handleIssuePrescription(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient) return;
    setRxLoading(true);
    setRxFeedback(null);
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
        setRxFeedback(data.error || "Unable to issue prescription.");
      }
    } finally {
      setRxLoading(false);
    }
  }

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-slate-500">
          No patients have shared their records with you yet. Once a patient
          approves access, they will appear here automatically.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Authorised Patient Selector */}
      <Card id="patients">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-emerald-600" />
            Authorised Patient Directory
          </CardTitle>
          <CardDescription>
            Select a consented patient to document consultations or issue
            e-prescriptions.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {patients.map((p) => {
            const active = p.patientId === selectedPatient.patientId;
            return (
              <button
                key={p.patientId}
                type="button"
                onClick={() => setSelectedPatientId(p.patientId)}
                className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                  active
                    ? "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500/30"
                    : "border-slate-200 hover:border-emerald-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{p.fullName}</p>
                  <Badge variant="default">
                    <ShieldCheck className="h-3 w-3" />
                    {p.consentScope}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {p.eleehiaHealthId} · {p.nextVisit}
                </p>
                <p className="mt-1.5 text-xs text-slate-700">{p.reason}</p>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Allergies: {p.allergies.join(", ")}</span>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Two-Column Interactive Clinical Forms */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Consultation Documentation + Eleehia AI SOAP Assistant */}
        <Card id="consultations" className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-emerald-600" />
                  Clinical Consultation Note
                </CardTitle>
                <CardDescription>
                  Documenting for <strong>{selectedPatient.fullName}</strong> (
                  {selectedPatient.eleehiaHealthId})
                </CardDescription>
              </div>
              <Badge variant="ai">
                <Sparkles className="h-3 w-3" />
                Eleehia AI SOAP Assist
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveConsultation} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Chief Complaint
                  </label>
                  <Input
                    required
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value)}
                    placeholder="e.g. Follow-up on blood pressure & mild headache"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Vitals
                  </label>
                  <Input
                    value={vitals}
                    onChange={(e) => setVitals(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Clinician Intake Notes (Optional for AI SOAP Draft)
                  </label>
                  <Button
                    type="button"
                    variant="subtle"
                    size="sm"
                    disabled={aiLoading || !chiefComplaint.trim() || !rawNotes.trim()}
                    onClick={handleGenerateSOAP}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiLoading ? "Drafting SOAP..." : "Draft with Eleehia AI"}
                  </Button>
                </div>
                <textarea
                  rows={2}
                  value={rawNotes}
                  onChange={(e) => setRawNotes(e.target.value)}
                  placeholder="Enter brief findings or lab context to draft structured Assessment & Plan..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>

              {aiDraft && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 space-y-1.5 text-xs text-teal-950">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      AI Draft Ready — Clinician Review Required
                    </span>
                    <ProvenanceBadge provenance={aiDraft.provenanceTag} />
                  </div>
                  <p>{aiDraft.patientTakeHomeSummary}</p>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Assessment (Clinician Verified)
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={assessment}
                    onChange={(e) => setAssessment(e.target.value)}
                    placeholder="Confirmed clinical assessment..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Plan &amp; Follow-Up
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    placeholder="Management plan, investigations, return precautions..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  />
                </div>
              </div>

              {noteStatus && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {noteStatus}
                </p>
              )}

              <Button type="submit" disabled={savingNote}>
                {savingNote ? "Finalising..." : "Sign & Finalise Consultation"}
              </Button>
            </form>

            {/* Recent Finalised Notes */}
            <div className="space-y-2.5 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recent Finalised Consultations ({consultations.length})
              </p>
              {consultations.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {note.patientName} — {note.chiefComplaint}
                    </span>
                    <Badge variant="info">Clinician Signed</Badge>
                  </div>
                  <p className="text-slate-600">
                    <strong>Assessment:</strong> {note.assessment}
                  </p>
                  <p className="text-slate-600">
                    <strong>Plan:</strong> {note.plan}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {note.authorName} · {formatClinicalDate(note.createdAt, true)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Audited E-Prescription Issuer */}
        <Card id="prescriptions" className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-emerald-600" />
              Issue Audited E-Prescription
            </CardTitle>
            <CardDescription>
              Enforces clinician permission, active patient consent, Zod
              validation, and audit logging server-side.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleIssuePrescription} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Medication Name
                </label>
                <Input
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="e.g. Lisinopril 10mg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Dosage
                  </label>
                  <Input
                    required
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="1 tablet"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Duration (Days)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Frequency
                </label>
                <Input
                  required
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Patient &amp; Pharmacist Instructions
                </label>
                <Input
                  required
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Take after breakfast; avoid NSAIDs."
                />
              </div>

              {rxFeedback && (
                <p className="text-xs font-medium text-emerald-700">
                  {rxFeedback}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={rxLoading}>
                {rxLoading ? "Issuing..." : "Issue E-Prescription"}
              </Button>
            </form>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Issued Prescriptions ({prescriptions.length})
              </p>
              {prescriptions.map((rx) => (
                <div
                  key={rx.id}
                  className="rounded-xl border border-slate-200 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {rx.medicationName}
                    </span>
                    <Badge variant="default" className="capitalize">
                      {rx.status}
                    </Badge>
                  </div>
                  <p className="text-slate-600">
                    {rx.patientName} · {rx.dosage} · {rx.frequency} ({rx.durationDays}d)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {rx.authorName} · {formatClinicalDate(rx.issuedAt)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
