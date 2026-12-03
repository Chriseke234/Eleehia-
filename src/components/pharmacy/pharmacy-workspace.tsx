"use client";

import * as React from "react";
import { CheckCircle2, ClipboardList, Package, Pill } from "lucide-react";
import type {
  DispensingLogEntry,
  PharmacyPrescriptionItem,
} from "@/modules/pharmacies/service";
import { formatClinicalDate, formatNgn } from "@/lib/utilities/format";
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

interface PharmacyWorkspaceProps {
  initialQueue: PharmacyPrescriptionItem[];
  initialLog: DispensingLogEntry[];
  catalogue: Array<{
    sku: string;
    name: string;
    stockStatus: string;
    unitPriceNgn: number;
  }>;
}

export function PharmacyWorkspace({
  initialQueue,
  initialLog,
  catalogue,
}: PharmacyWorkspaceProps) {
  const [queue, setQueue] = React.useState(initialQueue);
  const [log, setLog] = React.useState(initialLog);
  const [counselingMap, setCounselingMap] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  async function handleDispense(item: PharmacyPrescriptionItem) {
    const notes =
      counselingMap[item.id]?.trim() ||
      "Confirmed dosage timing, allergy check, and storage instructions with patient.";

    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/pharmacy/dispense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prescriptionId: item.id,
          patientHealthId: item.patientHealthId,
          medicationName: item.medicationName,
          quantityDispensed: item.quantityPrescribed,
          counselingNotes: notes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setQueue((prev) =>
          prev.map((rx) =>
            rx.id === item.id ? { ...rx, status: "dispensed" } : rx
          )
        );
        setLog((prev) => [data as DispensingLogEntry, ...prev]);
        setFeedback(
          `Dispensed ${item.medicationName} for ${item.patientHealthId} and logged audit trail.`
        );
      } else {
        setFeedback(data.error || "Unable to record dispensing.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card id="prescriptions">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-emerald-600" />
            Prescription Verification &amp; Dispensing Queue
          </CardTitle>
          <CardDescription>
            Scoped access: pharmacists see only authorised prescription items
            needed to validate and dispense safely.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedback && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              {feedback}
            </p>
          )}

          {queue.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">
                      {item.medicationName}
                    </p>
                    <Badge variant="secondary">{item.dosage}</Badge>
                    <Badge
                      variant={
                        item.status === "dispensed"
                          ? "default"
                          : item.status === "verified"
                            ? "info"
                            : "warning"
                      }
                      className="capitalize"
                    >
                      {item.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Patient: <strong>{item.patientName}</strong> (
                    {item.patientHealthId}) · Prescriber: {item.prescribedBy} (
                    {item.prescriberLicense})
                  </p>
                </div>
              </div>

              {item.status !== "dispensed" && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={counselingMap[item.id] ?? ""}
                    onChange={(e) =>
                      setCounselingMap((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Pharmacist counseling notes (optional override)..."
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => handleDispense(item)}
                  >
                    {busyId === item.id
                      ? "Recording..."
                      : `Verify & Dispense (${item.quantityPrescribed})`}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="dispensing">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-emerald-600" />
              Dispensing Audit Log ({log.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {log.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    {entry.medicationName} (Qty {entry.quantityDispensed})
                  </span>
                  <Badge variant="default">{entry.patientHealthId}</Badge>
                </div>
                <p className="text-slate-600">{entry.counselingNotes}</p>
                <p className="text-[11px] text-slate-400">
                  {entry.dispensedBy} · {formatClinicalDate(entry.dispensedAt, true)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card id="inventory">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-emerald-600" />
              Medication Catalogue
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {catalogue.map((med) => (
              <div
                key={med.sku}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{med.name}</p>
                  <p className="text-slate-500">{med.sku}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      med.stockStatus === "In Stock" ? "default" : "warning"
                    }
                  >
                    {med.stockStatus}
                  </Badge>
                  <span className="font-bold text-slate-900">
                    {formatNgn(med.unitPriceNgn)}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
