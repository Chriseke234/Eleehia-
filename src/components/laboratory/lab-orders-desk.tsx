"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Microscope,
  Search,
  X,
} from "lucide-react";
import {
  LAB_STAGE_ORDER,
  type LabOrderStage,
} from "@/modules/laboratories/constants";
import type { LabTestOrder } from "@/modules/laboratories/service";
import { cn, formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ToggleSwitch } from "@/components/ui/toggle-switch";

interface LabOrdersDeskProps {
  initialOrders: LabTestOrder[];
}

export function LabOrdersDesk({ initialOrders }: LabOrdersDeskProps) {
  const [orders, setOrders] = React.useState<LabTestOrder[]>(initialOrders);
  const [query, setQuery] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState<string>("all");
  const [resultDrafts, setResultDrafts] = React.useState<Record<string, string>>(
    {}
  );
  const [abnormalFlags, setAbnormalFlags] = React.useState<
    Record<string, boolean>
  >({});
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function advanceOrder(order: LabTestOrder, nextStage: LabOrderStage) {
    setBusyId(order.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/laboratory/orders/${order.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStage,
          resultSummary: resultDrafts[order.id] ?? order.resultSummary,
          flaggedAbnormal: abnormalFlags[order.id] ?? order.flaggedAbnormal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update order stage.");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                stage: data.stage as LabOrderStage,
                resultSummary: resultDrafts[order.id] ?? o.resultSummary,
                flaggedAbnormal: abnormalFlags[order.id] ?? o.flaggedAbnormal,
                authorisedBy: data.authorisedBy ?? o.authorisedBy,
                updatedAt: data.updatedAt ?? o.updatedAt,
              }
            : o
        )
      );
      setNotice(
        nextStage === "released"
          ? `${order.testName} (${order.barcode}) released and synced to patient health records.`
          : `${order.testName} (${order.barcode}) moved to "${nextStage.replace("_", " ")}".`
      );
    } catch {
      setError("Network error while updating lab order.");
    } finally {
      setBusyId(null);
    }
  }

  const filteredOrders = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStage = stageFilter === "all" || o.stage === stageFilter;
      const matchQ =
        !q ||
        o.testName.toLowerCase().includes(q) ||
        o.barcode.toLowerCase().includes(q) ||
        o.patientName.toLowerCase().includes(q) ||
        o.eleehiaHealthId.toLowerCase().includes(q);
      return matchStage && matchQ;
    });
  }, [orders, query, stageFilter]);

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

      <Card>
        <CardHeader className="space-y-4 border-b border-slate-100 pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Microscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Active Diagnostic Orders ({filteredOrders.length})
              </CardTitle>
              <CardDescription>
                Progress samples through intake, processing, and authorised
                release to patients.
              </CardDescription>
            </div>

            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search barcode, patient, or test..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {["all", ...LAB_STAGE_ORDER].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium capitalize transition cursor-pointer",
                  stageFilter === st
                    ? "bg-[#2E6B4E] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                )}
              >
                {st.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="divide-y divide-slate-100 p-0">
          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No diagnostic orders match this filter
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Incoming lab orders from clinicians and hospitals appear here
                for barcoded sample tracking and result release.
              </p>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const currentIdx = LAB_STAGE_ORDER.indexOf(order.stage);
              const nextStage =
                currentIdx >= 0 && currentIdx < LAB_STAGE_ORDER.length - 1
                  ? LAB_STAGE_ORDER[currentIdx + 1]
                  : null;
              const isBusy = busyId === order.id;
              const draft = resultDrafts[order.id] ?? order.resultSummary ?? "";
              const isAbnormal =
                abnormalFlags[order.id] ?? Boolean(order.flaggedAbnormal);

              return (
                <div key={order.id} className="space-y-3 px-5 py-4 sm:px-6">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-950">
                          {order.testName}
                        </p>
                        <Badge variant="secondary" className="clinical-mono">
                          {order.barcode}
                        </Badge>
                        <Badge
                          variant={
                            order.stage === "released"
                              ? "default"
                              : order.flaggedAbnormal
                                ? "destructive"
                                : "warning"
                          }
                          className="capitalize"
                        >
                          {order.stage.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {order.patientName} ({order.eleehiaHealthId}) ·{" "}
                        {order.sampleType} · Updated{" "}
                        {formatClinicalDate(order.updatedAt, true)}
                      </p>
                    </div>

                    {nextStage && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void advanceOrder(order, nextStage)}
                      >
                        {isBusy && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        )}
                        Move to {nextStage.replace(/_/g, " ")}
                      </Button>
                    )}
                  </div>

                  {order.stage !== "released" && (
                    <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBF9] p-3 sm:grid-cols-[1fr_auto] sm:items-center">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setResultDrafts((p) => ({
                            ...p,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="Enter structured result summary or reference notes before release..."
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <ToggleSwitch
                          id={`abnormal-${order.id}`}
                          size="sm"
                          checked={isAbnormal}
                          onChange={(checked) =>
                            setAbnormalFlags((p) => ({
                              ...p,
                              [order.id]: checked,
                            }))
                          }
                          ariaLabel="Flag abnormal result"
                        />
                        <label
                          htmlFor={`abnormal-${order.id}`}
                          className="cursor-pointer text-xs font-medium text-slate-700 select-none"
                        >
                          Abnormal flag
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
