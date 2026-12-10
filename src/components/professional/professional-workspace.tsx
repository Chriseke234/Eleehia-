"use client";

import * as React from "react";
import {
  AlertCircle,
  Briefcase,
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
import type { AffiliationRecord } from "@/modules/professionals/affiliations";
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
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { DoctorPracticeAndAffiliations } from "@/components/professional/doctor-practice-and-affiliations";

interface ProfessionalWorkspaceProps {
  patients: AuthorisedPatientSummary[];
  initialPrescriptions: IssuedPrescription[];
  initialConsultations: ClinicalConsultationNote[];
  initialAffiliations?: AffiliationRecord[];
  unsettledEarningsNgn?: number;
  settledEarningsNgn?: number;
}

type DoctorTab = "consultations" | "prescriptions" | "practice";

export function ProfessionalWorkspace({
  patients,
  initialPrescriptions,
  initialConsultations,
  initialAffiliations = [],
  unsettledEarningsNgn = 0,
  settledEarningsNgn = 0,
}: ProfessionalWorkspaceProps) {
  const [activeTab, setActiveTab] = React.useState<DoctorTab>("consultations");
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

  const tabs = [
    {
      id: "consultations" as const,
      label: "Consultations & SOAP",
      count: consultations.length,
      icon: <FileText className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "prescriptions" as const,
      label: "E-Prescriptions",
      count: prescriptions.length,
      icon: <Pill className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "practice" as const,
      label: "Practice & Earnings",
      count: initialAffiliations.length,
      icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  const renderPatientRail = () => (
    <Card id="patients" className="lg:col-span-4">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
          Consented Patients
        </CardTitle>
        <CardDescription>
          Select an authorised patient chart
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-slate-100 p-0">
        {patients.map((p) => {
          const active = selectedPatient?.patientId === p.patientId;
          return (
            <button
              key={p.patientId}
              type="button"
              onClick={() => setSelectedPatientId(p.patientId)}
              className={`w-full border-l-2 px-5 py-4 text-left transition-colors cursor-pointer ${
                active
                  ? "border-l-[#2E6B4E] bg-[#EAF3EE]/45"
                  : "border-l-transparent hover:bg-[#FAFBF9]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-950">
                  {p.fullName}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4E38]">
                  <ShieldCheck className="h-3 w-3 text-[#2E6B4E]" aria-hidden="true" />
                  {p.consentScope}
                </span>
              </div>
              <p className="clinical-mono mt-1 text-[11px] text-slate-500">
                {p.eleehiaHealthId} · {p.nextVisit}
              </p>
              <p className="mt-1.5 text-xs text-slate-600">{p.reason}</p>
              {p.allergies.length > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Allergies: {p.allergies.join(", ")}</span>
                </p>
              )}
            </button>
          );
        })}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <WorkspaceTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Doctor workspace sections"
      />

      {activeTab === "consultations" && (
        <>
          {!selectedPatient ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500">
                No patients have shared their records with you yet. Once a
                patient approves access, they will appear here automatically.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {renderPatientRail()}

              <div className="space-y-6 lg:col-span-8">
                {/* Clinical Consultation Form */}
                <Card id="consultations">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle>Clinical Consultation Note</CardTitle>
                        <CardDescription>
                          Charting for{" "}
                          <strong className="text-slate-900">
                            {selectedPatient.fullName}
                          </strong>{" "}
                          <span className="clinical-mono text-xs">
                            ({selectedPatient.eleehiaHealthId})
                          </span>
                        </CardDescription>
                      </div>
                      <Badge variant="ai">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        AI SOAP Assist
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-5">
                    <form onSubmit={handleSaveConsultation} className="space-y-4">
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

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-slate-700">
                            Clinician Intake Notes (Optional for AI SOAP Draft)
                          </label>
                          <Button
                            type="button"
                            variant="subtle"
                            size="sm"
                            disabled={
                              aiLoading ||
                              !chiefComplaint.trim() ||
                              !rawNotes.trim()
                            }
                            onClick={handleGenerateSOAP}
                          >
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            {aiLoading ? "Drafting SOAP..." : "Draft with Eleehia AI"}
                          </Button>
                        </div>
                        <textarea
                          rows={2}
                          value={rawNotes}
                          onChange={(e) => setRawNotes(e.target.value)}
                          placeholder="Enter brief findings or lab context to draft structured Assessment & Plan..."
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]"
                        />
                      </div>

                      {aiDraft && (
                        <div className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/50 p-3.5 space-y-1.5 text-xs text-[#1D4E38]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold">
                              AI Draft Ready — Clinician Review Required
                            </span>
                            <ProvenanceBadge provenance={aiDraft.provenanceTag} />
                          </div>
                          <p className="text-slate-700">
                            {aiDraft.patientTakeHomeSummary}
                          </p>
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
                            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]"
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
                            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]"
                          />
                        </div>
                      </div>

                      {noteStatus && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-[#1D4E38]">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
                          {noteStatus}
                        </p>
                      )}

                      <Button
                        type="submit"
                        className="bg-[#2E6B4E] hover:bg-[#24553E]"
                        disabled={savingNote}
                      >
                        {savingNote
                          ? "Finalising..."
                          : "Sign & Finalise Consultation"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Hairline Finalised Consultations Ledger */}
                <Card>
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle>
                      Recent Finalised Consultations ({consultations.length})
                    </CardTitle>
                    <CardDescription>
                      Immutable signed notes linked to patient timelines
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="divide-y divide-slate-100 p-0">
                    {consultations.length === 0 ? (
                      <div className="p-6 text-xs text-slate-500">
                        No signed consultation notes yet.
                      </div>
                    ) : (
                      consultations.map((note) => (
                        <article key={note.id} className="space-y-1.5 px-5 py-4 text-xs sm:px-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-950">
                              {note.patientName} — {note.chiefComplaint}
                            </span>
                            <Badge variant="default">Clinician Signed</Badge>
                          </div>
                          <p className="text-slate-600">
                            <strong className="text-slate-800">Assessment:</strong>{" "}
                            {note.assessment}
                          </p>
                          <p className="text-slate-600">
                            <strong className="text-slate-800">Plan:</strong>{" "}
                            {note.plan}
                          </p>
                          <p className="clinical-mono text-[11px] text-slate-400">
                            {note.authorName} ·{" "}
                            {formatClinicalDate(note.createdAt, true)}
                          </p>
                        </article>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "prescriptions" && (
        <>
          {!selectedPatient ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500">
                Select an authorised patient once consent is granted to issue
                e-prescriptions.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Issue E-Prescription Form */}
              <Card id="prescriptions" className="lg:col-span-5">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <Pill className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                    Issue Audited E-Prescription
                  </CardTitle>
                  <CardDescription>
                    Issuing for{" "}
                    <strong className="text-slate-900">
                      {selectedPatient.fullName}
                    </strong>{" "}
                    ({selectedPatient.eleehiaHealthId})
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-5">
                  <form onSubmit={handleIssuePrescription} className="space-y-3.5">
                    {patients.length > 1 && (
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700">
                          Patient
                        </label>
                        <select
                          value={selectedPatient.patientId}
                          onChange={(e) => setSelectedPatientId(e.target.value)}
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]"
                        >
                          {patients.map((p) => (
                            <option key={p.patientId} value={p.patientId}>
                              {p.fullName} ({p.eleehiaHealthId})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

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
                      <p className="text-xs font-medium text-[#1D4E38]">
                        {rxFeedback}
                      </p>
                    )}

                    <Button
                      type="submit"
                      className="w-full bg-[#2E6B4E] hover:bg-[#24553E]"
                      disabled={rxLoading}
                    >
                      {rxLoading ? "Issuing..." : "Issue E-Prescription"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Issued Prescriptions Hairline Ledger */}
              <Card className="lg:col-span-7">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <CardTitle>
                    Issued Prescriptions ({prescriptions.length})
                  </CardTitle>
                  <CardDescription>
                    Audit-logged prescriptions synced to patients and pharmacies
                  </CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-slate-100 p-0">
                  {prescriptions.length === 0 ? (
                    <div className="p-6 text-xs text-slate-500">
                      No prescriptions issued yet.
                    </div>
                  ) : (
                    prescriptions.map((rx) => (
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
          )}
        </>
      )}

      {activeTab === "practice" && (
        <DoctorPracticeAndAffiliations
          initialAffiliations={initialAffiliations}
          unsettledEarningsNgn={unsettledEarningsNgn}
          settledEarningsNgn={settledEarningsNgn}
        />
      )}
    </div>
  );
}
