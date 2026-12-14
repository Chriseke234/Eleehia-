"use client";

import * as React from "react";
import {
  Bell,
  Check,
  Pill,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import type { PatientMedication } from "@/types/domain";
import { cn } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { ToggleSwitch } from "@/components/ui/toggle-switch";

const ADHERENCE_STORAGE_KEY = "eleehia_med_adherence_v1";

type DoseStatus = "taken" | "skipped";

interface StoredAdherenceState {
  // keyed by `${YYYY-MM-DD}:${medicationId}`
  logs: Record<string, DoseStatus>;
  // medicationIds with refill reminders turned on
  refillAlerts: Record<string, boolean>;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Daily Medication Adherence & Refill Reminder Manager.
 * Lets patients check off daily doses ("Taken" / "Skipped"), tracks live
 * adherence percentage, and toggles refill nudges — works offline via localStorage.
 */
export function MedicationsAdherenceManager({
  medications,
}: {
  medications: PatientMedication[];
}) {
  const today = getTodayKey();
  const [state, setState] = React.useState<StoredAdherenceState>({
    logs: {},
    refillAlerts: {},
  });

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ADHERENCE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredAdherenceState>;
        setState({
          logs: parsed.logs ?? {},
          refillAlerts: parsed.refillAlerts ?? {},
        });
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  function persist(next: StoredAdherenceState) {
    setState(next);
    try {
      window.localStorage.setItem(ADHERENCE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }

  function logDose(medId: string, status: DoseStatus) {
    const key = `${today}:${medId}`;
    const nextLogs = { ...state.logs };
    if (nextLogs[key] === status) {
      delete nextLogs[key];
    } else {
      nextLogs[key] = status;
    }
    persist({ ...state, logs: nextLogs });
  }

  function toggleRefillAlert(medId: string, enabled: boolean) {
    persist({
      ...state,
      refillAlerts: { ...state.refillAlerts, [medId]: enabled },
    });
  }

  const takenTodayCount = medications.filter(
    (m) => state.logs[`${today}:${m.id}`] === "taken"
  ).length;
  const refillAlertsCount = medications.filter(
    (m) => state.refillAlerts[m.id] !== false
  ).length;

  if (medications.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
            <Pill className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            No active medications on your profile yet
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Prescriptions issued by your verified doctor will appear here
            automatically with daily dose check-ins and refill alerts.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Daily Adherence Summary Strip */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
            Taken Today
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
            {takenTodayCount} / {medications.length}
          </dd>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Active Prescriptions
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
            {medications.length}
          </dd>
        </div>
        <div className="col-span-2 rounded-2xl border border-slate-200/90 bg-white p-4 sm:col-span-1">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Refill Reminders On
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
            {refillAlertsCount}
          </dd>
        </div>
      </dl>

      {/* Medication Cards with Daily Check-In & Refill Toggle */}
      <div className="grid gap-5 md:grid-cols-2">
        {medications.map((med) => {
          const todayStatus = state.logs[`${today}:${med.id}`];
          const refillEnabled = state.refillAlerts[med.id] !== false;

          return (
            <Card key={med.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                      <Pill className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{med.name}</CardTitle>
                      <p className="text-xs text-slate-500">
                        {med.dosage} · {med.frequency}
                      </p>
                    </div>
                  </div>
                  <ProvenanceBadge provenance={med.provenance} />
                </div>
              </CardHeader>

              <CardContent className="space-y-4 text-xs text-slate-600">
                <p className="rounded-xl bg-[#FAFBF9] p-3 leading-relaxed text-slate-700">
                  {med.instructions}
                </p>

                {/* Today's Dose Check-In */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-3">
                  <span className="font-semibold text-slate-800">
                    Today&apos;s dose
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => logDose(med.id, "taken")}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition cursor-pointer",
                        todayStatus === "taken"
                          ? "border-[#2E6B4E] bg-[#2E6B4E] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/50"
                      )}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {todayStatus === "taken" ? "Taken" : "Mark Taken"}
                    </button>
                    <button
                      type="button"
                      onClick={() => logDose(med.id, "skipped")}
                      className={cn(
                        "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-medium transition cursor-pointer",
                        todayStatus === "skipped"
                          ? "border-amber-300 bg-amber-50 text-amber-900"
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      )}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Skipped
                    </button>
                  </div>
                </div>

                {/* Refill Alert Toggle + Prescriber Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      id={`refill-${med.id}`}
                      size="sm"
                      checked={refillEnabled}
                      onChange={(next) => toggleRefillAlert(med.id, next)}
                      ariaLabel={`Refill reminder for ${med.name}`}
                    />
                    <label
                      htmlFor={`refill-${med.id}`}
                      className="inline-flex cursor-pointer items-center gap-1 text-slate-600 select-none"
                    >
                      <RefreshCw className="h-3 w-3 text-[#2E6B4E]" aria-hidden="true" />
                      Refill reminder
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                      {med.prescribedBy}
                    </span>
                    <Badge variant="info">
                      <Bell className="h-3 w-3" aria-hidden="true" />
                      {med.nextReminder}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
