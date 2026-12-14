"use client";

import * as React from "react";
import { AlertCircle, Search, ShieldCheck, Stethoscope } from "lucide-react";
import type { AuthorisedPatientSummary } from "@/modules/clinical/service";
import { cn } from "@/lib/utilities/format";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PatientChartRailProps {
  patients: AuthorisedPatientSummary[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
}

/**
 * Shared searchable rail of consented patient charts used across
 * Consultations and E-Prescriptions. Surfaces consent scope and
 * recorded allergies clearly before any clinical action.
 */
export function PatientChartRail({
  patients,
  selectedPatientId,
  onSelectPatient,
}: PatientChartRailProps) {
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.eleehiaHealthId.toLowerCase().includes(q) ||
        p.reason.toLowerCase().includes(q)
    );
  }, [patients, query]);

  return (
    <Card className="lg:col-span-4">
      <CardHeader className="space-y-3 border-b border-slate-100 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Stethoscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Consented Patients ({patients.length})
          </CardTitle>
          <CardDescription>
            Select an authorised patient chart to begin
          </CardDescription>
        </div>

        {patients.length > 0 && (
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or Eleehia ID..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
            />
          </div>
        )}
      </CardHeader>

      <CardContent className="divide-y divide-slate-100 p-0">
        {filtered.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">
            {patients.length === 0
              ? "No patients have granted access yet."
              : "No consented patients match your search."}
          </div>
        ) : (
          filtered.map((p) => {
            const active = selectedPatientId === p.patientId;
            return (
              <button
                key={p.patientId}
                type="button"
                onClick={() => onSelectPatient(p.patientId)}
                className={cn(
                  "w-full border-l-2 px-5 py-4 text-left transition-colors cursor-pointer",
                  active
                    ? "border-l-[#2E6B4E] bg-[#EAF3EE]/45"
                    : "border-l-transparent hover:bg-[#FAFBF9]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-950">
                    {p.fullName}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EAF3EE] px-2 py-0.5 text-[10px] font-semibold text-[#1D4E38]">
                    <ShieldCheck className="h-3 w-3 text-[#2E6B4E]" aria-hidden="true" />
                    {p.consentScope}
                  </span>
                </div>
                <p className="clinical-mono mt-1 text-[11px] text-slate-500">
                  {p.eleehiaHealthId} · {p.nextVisit}
                </p>
                <p className="mt-1.5 text-xs text-slate-600">{p.reason}</p>
                {p.allergies.length > 0 && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Allergies: {p.allergies.join(", ")}</span>
                  </p>
                )}
              </button>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
