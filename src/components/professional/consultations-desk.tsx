"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Search,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import type {
  AuthorisedPatientSummary,
  ClinicalConsultationNote,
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
import { PatientChartRail } from "@/components/professional/patient-chart-rail";

interface ConsultationsDeskProps {
  patients: AuthorisedPatientSummary[];
  initialConsultations: ClinicalConsultationNote[];
  initialPatientId?: string;
}

/**
 * Upgraded Clinical Consultations & SOAP Charting Desk.
 * - Uses structured, empty-by-default vitals inputs (zero pre-filled dummy values).
 * - Displays an active allergy safety banner for the selected patient.
 * - Provides searchable finalised consultation history.
 */
export function ConsultationsDesk({
  patients,
  initialConsultations,
  initialPatientId,
}: ConsultationsDeskProps) {
  const [selectedPatientId, setSelectedPatientId] = React.useState(
    initialPatientId && patients.some((p) => p.patientId === initialPatientId)
      ? initialPatientId
      : (patients[0]?.patientId ?? "")
  );
  const selectedPatient =
    patients.find((p) => p.patientId === selectedPatientId) ?? patients[0] ?? null;

  const [consultations, setConsultations] =
    React.useState<ClinicalConsultationNote[]>(initialConsultations);
  const [noteQuery, setNoteQuery] = React.useState("");

  // Structured vitals (empty by default — never pre-filled with dummy numbers)
  const [bp, setBp] = React.useState("");
  const [hr, setHr] = React.useState("");
  const [temp, setTemp] = React.useState("");
  const [spo2, setSpo2] = React.useState("");

  const [chiefComplaint, setChiefComplaint] = React.useState("");
  const [rawNotes, setRawNotes] = React.useState("");
  const [assessment, setAssessment] = React.useState("");
  const [plan, setPlan] = React.useState("");
  const [aiDraft, setAiDraft] = React.useState<ClinicalAssistResponse | null>(
    null
  );
  const [aiLoading, setAiLoading] = React.useState(false);
  const [savingNote, setSavingNote] = React.useState(false);
  const [noteStatus, setNoteStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function composeVitalsString(): string {
    const parts: string[] = [];
    if (bp.trim()) parts.push(`BP ${bp.trim()} mmHg`);
    if (hr.trim()) parts.push(`HR ${hr.trim()} bpm`);
    if (temp.trim()) parts.push(`Temp ${temp.trim()}°C`);
    if (spo2.trim()) parts.push(`SpO2 ${spo2.trim()}%`);
    return parts.join(" · ");
  }

  async function handleGenerateSOAP() {
    if (!selectedPatient || !chiefComplaint.trim() || !rawNotes.trim()) return;
    setAiLoading(true);
    setNoteStatus(null);
    setError(null);
    try {
      const res = await fetch("/api/ai/clinical-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: selectedPatient.fullName,
          chiefComplaint,
          rawNotes,
          vitals: composeVitalsString() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const draft = data as ClinicalAssistResponse;
        setAiDraft(draft);
        setAssessment(draft.soapSummary.assessmentDraft);
        setPlan(draft.soapSummary.planDraft);
      } else {
        setError(data.error || "Unable to draft SOAP summary.");
      }
    } catch {
      setError("Network error while drafting SOAP summary.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSaveConsultation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPatient) return;
    setSavingNote(true);
    setNoteStatus(null);
    setError(null);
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
          vitals: composeVitalsString() || "Not recorded",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setConsultations((prev) => [data as ClinicalConsultationNote, ...prev]);
        setChiefComplaint("");
        setBp("");
        setHr("");
        setTemp("");
        setSpo2("");
        setRawNotes("");
        setAssessment("");
        setPlan("");
        setAiDraft(null);
        setNoteStatus("Consultation note finalised and audit-logged.");
      } else {
        setError(data.error || "Could not save consultation note.");
      }
    } catch {
      setError("Network error while saving consultation note.");
    } finally {
      setSavingNote(false);
    }
  }

  const filteredConsultations = React.useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return consultations;
    return consultations.filter(
      (n) =>
        n.patientName.toLowerCase().includes(q) ||
        n.chiefComplaint.toLowerCase().includes(q) ||
        n.assessment.toLowerCase().includes(q)
    );
  }, [consultations, noteQuery]);

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            No consented patients yet
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Patients control access to their health records on Eleehia. Once a
            patient shares their chart or books a visit with you, they will
            appear here for clinical charting.
          </p>
          <Link
            href="/doctor/practice"
            className="mt-4 inline-flex h-9 items-center justify-center rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 px-4 text-xs font-semibold text-[#1D4E38] hover:bg-[#EAF3EE]"
          >
            Configure Independent Practice &amp; Affiliations
          </Link>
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
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-base">
              New Clinical Consultation Note
            </CardTitle>
            <CardDescription>
              Charting for{" "}
              <strong className="text-slate-900">
                {selectedPatient.fullName}
              </strong>{" "}
              <span className="clinical-mono text-xs">
                ({selectedPatient.eleehiaHealthId})
              </span>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            {selectedPatient.allergies.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <p>
                  <strong>Recorded Allergies:</strong>{" "}
                  {selectedPatient.allergies.join(", ")}. Verify before
                  finalising treatment plans.
                </p>
              </div>
            )}

            <form onSubmit={handleSaveConsultation} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="chief-complaint"
                  className="text-xs font-semibold text-slate-700"
                >
                  Chief Complaint
                </label>
                <Input
                  id="chief-complaint"
                  required
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="e.g. Follow-up on blood pressure and mild headache"
                />
              </div>

              {/* Structured Vitals Grid (No Dummy Defaults) */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">
                  Recorded Vitals (Optional)
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <label
                      htmlFor="vital-bp"
                      className="mb-1 block text-[11px] text-slate-500"
                    >
                      Blood Pressure (mmHg)
                    </label>
                    <Input
                      id="vital-bp"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                      placeholder="120/80"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="vital-hr"
                      className="mb-1 block text-[11px] text-slate-500"
                    >
                      Heart Rate (bpm)
                    </label>
                    <Input
                      id="vital-hr"
                      value={hr}
                      onChange={(e) => setHr(e.target.value)}
                      placeholder="72"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="vital-temp"
                      className="mb-1 block text-[11px] text-slate-500"
                    >
                      Temperature (°C)
                    </label>
                    <Input
                      id="vital-temp"
                      value={temp}
                      onChange={(e) => setTemp(e.target.value)}
                      placeholder="36.6"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="vital-spo2"
                      className="mb-1 block text-[11px] text-slate-500"
                    >
                      SpO2 (%)
                    </label>
                    <Input
                      id="vital-spo2"
                      value={spo2}
                      onChange={(e) => setSpo2(e.target.value)}
                      placeholder="98"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="intake-notes"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Clinician Intake Notes (Optional for SOAP Draft)
                  </label>
                  <Button
                    type="button"
                    variant="subtle"
                    size="sm"
                    disabled={
                      aiLoading || !chiefComplaint.trim() || !rawNotes.trim()
                    }
                    onClick={() => void handleGenerateSOAP()}
                  >
                    {aiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {aiLoading ? "Drafting SOAP..." : "Generate SOAP Draft"}
                  </Button>
                </div>
                <textarea
                  id="intake-notes"
                  rows={2}
                  value={rawNotes}
                  onChange={(e) => setRawNotes(e.target.value)}
                  placeholder="Enter brief findings or lab context to draft structured Assessment & Plan..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                />
              </div>

              {aiDraft && (
                <div className="space-y-1.5 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/50 p-3.5 text-xs text-[#1D4E38]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      SOAP Draft Ready — Clinician Verification Required
                    </span>
                    <ProvenanceBadge provenance={aiDraft.provenanceTag} />
                  </div>
                  <p className="text-slate-700">
                    {aiDraft.patientTakeHomeSummary}
                  </p>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="clinical-assessment"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Assessment (Clinician Verified)
                  </label>
                  <textarea
                    id="clinical-assessment"
                    required
                    rows={3}
                    value={assessment}
                    onChange={(e) => setAssessment(e.target.value)}
                    placeholder="Confirmed clinical assessment..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="clinical-plan"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Plan &amp; Follow-Up
                  </label>
                  <textarea
                    id="clinical-plan"
                    required
                    rows={3}
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    placeholder="Management plan, investigations, return precautions..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                  />
                </div>
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </p>
              )}

              {noteStatus && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#1D4E38]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
                  {noteStatus}
                </p>
              )}

              <Button type="submit" disabled={savingNote}>
                {savingNote && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {savingNote ? "Finalising..." : "Sign & Finalise Consultation"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Searchable Finalised Consultations Ledger */}
        <Card>
          <CardHeader className="flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Signed Consultations ({filteredConsultations.length})
              </CardTitle>
              <CardDescription>
                Immutable clinician-signed notes synced to patient timelines
              </CardDescription>
            </div>

            {consultations.length > 0 && (
              <div className="relative sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={noteQuery}
                  onChange={(e) => setNoteQuery(e.target.value)}
                  placeholder="Filter signed notes..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                />
              </div>
            )}
          </CardHeader>

          <CardContent className="divide-y divide-slate-100 p-0">
            {filteredConsultations.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-slate-500">
                No signed consultation notes yet.
              </div>
            ) : (
              filteredConsultations.map((note) => (
                <article
                  key={note.id}
                  className="space-y-1.5 px-5 py-4 text-xs sm:px-6"
                >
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
  );
}
