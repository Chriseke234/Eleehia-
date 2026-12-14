"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pill,
  Search,
  X,
} from "lucide-react";
import type {
  DispensingLogEntry,
  PharmacyPrescriptionItem,
} from "@/modules/pharmacies/service";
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

interface PharmacyDispensingDeskProps {
  initialQueue: PharmacyPrescriptionItem[];
  initialLog: DispensingLogEntry[];
}

export function PharmacyDispensingDesk({
  initialQueue,
  initialLog,
}: PharmacyDispensingDeskProps) {
  const [queue, setQueue] = React.useState(initialQueue);
  const [log, setLog] = React.useState(initialLog);
  const [query, setQuery] = React.useState("");
  const [selectedRx, setSelectedRx] =
    React.useState<PharmacyPrescriptionItem | null>(initialQueue[0] ?? null);

  const [quantity, setQuantity] = React.useState(
    String(initialQueue[0]?.quantityPrescribed ?? 30)
  );
  const [counseling, setCounseling] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function selectPrescription(rx: PharmacyPrescriptionItem) {
    setSelectedRx(rx);
    setQuantity(String(rx.quantityPrescribed));
    setCounseling("");
    setError(null);
  }

  async function handleDispense(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRx) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/pharmacy/dispense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prescriptionId: selectedRx.id,
          patientHealthId: selectedRx.patientHealthId,
          medicationName: selectedRx.medicationName,
          quantityDispensed: Number(quantity),
          counselingNotes: counseling,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to record dispensing.");
        return;
      }

      setLog((prev) => [data as DispensingLogEntry, ...prev]);
      setQueue((prev) =>
        prev.map((q) =>
          q.id === selectedRx.id ? { ...q, status: "dispensed" } : q
        )
      );
      setSelectedRx((prev) => (prev ? { ...prev, status: "dispensed" } : null));
      setCounseling("");
      setNotice(
        `Dispensed ${selectedRx.medicationName} for ${selectedRx.patientName} and recorded in audit log.`
      );
    } catch {
      setError("Network error while recording dispensing.");
    } finally {
      setBusy(false);
    }
  }

  const filteredQueue = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return queue;
    return queue.filter(
      (rx) =>
        rx.medicationName.toLowerCase().includes(q) ||
        rx.patientName.toLowerCase().includes(q) ||
        rx.patientHealthId.toLowerCase().includes(q)
    );
  }, [queue, query]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-4 py-3 text-xs font-medium text-[#1D4E38]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Incoming E-Prescriptions Queue */}
        <Card className="lg:col-span-6">
          <CardHeader className="space-y-3 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Pill className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Incoming Prescriptions ({filteredQueue.length})
              </CardTitle>
              <CardDescription>
                Select an e-prescription to verify and log dispensing
              </CardDescription>
            </div>

            {queue.length > 0 && (
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search patient, Eleehia ID, or medication..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                />
              </div>
            )}
          </CardHeader>

          <CardContent className="divide-y divide-slate-100 p-0">
            {filteredQueue.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No prescriptions in the dispensing queue yet.
              </div>
            ) : (
              filteredQueue.map((rx) => {
                const active = selectedRx?.id === rx.id;
                return (
                  <button
                    key={rx.id}
                    type="button"
                    onClick={() => selectPrescription(rx)}
                    className={`w-full border-l-2 px-5 py-4 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-l-[#2E6B4E] bg-[#EAF3EE]/45"
                        : "border-l-transparent hover:bg-[#FAFBF9]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-950">
                        {rx.medicationName}
                      </p>
                      <Badge
                        variant={
                          rx.status === "dispensed" ? "default" : "warning"
                        }
                        className="capitalize"
                      >
                        {rx.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {rx.patientName} ({rx.patientHealthId}) · {rx.dosage}
                    </p>
                    <p className="clinical-mono mt-0.5 text-[11px] text-slate-400">
                      {rx.prescribedBy} · {formatClinicalDate(rx.issuedAt)}
                    </p>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Audited Dispensing Form + Recent Log */}
        <div className="space-y-6 lg:col-span-6">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-base">
                Record Audited Dispensing
              </CardTitle>
              <CardDescription>
                {selectedRx
                  ? `Dispensing ${selectedRx.medicationName} for ${selectedRx.patientName}`
                  : "Select a prescription from the queue to dispense"}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              {!selectedRx ? (
                <p className="text-xs text-slate-500">
                  No prescription selected.
                </p>
              ) : selectedRx.status === "dispensed" ? (
                <p className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/50 p-3.5 text-xs font-medium text-[#1D4E38]">
                  This prescription has already been dispensed and audit-logged.
                </p>
              ) : (
                <form onSubmit={handleDispense} className="space-y-3.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="disp-qty"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Quantity Dispensed (units / days)
                    </label>
                    <Input
                      id="disp-qty"
                      type="number"
                      min={1}
                      max={365}
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="disp-notes"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Pharmacist Counseling Notes
                    </label>
                    <textarea
                      id="disp-notes"
                      required
                      rows={3}
                      value={counseling}
                      onChange={(e) => setCounseling(e.target.value)}
                      placeholder="Confirm dosage timing, food interactions, and side-effect precautions..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                    />
                  </div>
                  <Button type="submit" disabled={busy}>
                    {busy && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    {busy ? "Recording..." : "Confirm & Dispense"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-base">
                Recent Dispensing Log ({log.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {log.length === 0 ? (
                <div className="px-6 py-8 text-center text-xs text-slate-500">
                  No dispensing records logged yet.
                </div>
              ) : (
                log.slice(0, 5).map((entry) => (
                  <div
                    key={entry.id}
                    className="space-y-1 px-5 py-3.5 text-xs sm:px-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">
                        {entry.medicationName} ({entry.quantityDispensed} units)
                      </p>
                      <span className="clinical-mono text-[11px] text-slate-400">
                        {formatClinicalDate(entry.dispensedAt, true)}
                      </span>
                    </div>
                    <p className="text-slate-600">{entry.counselingNotes}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
