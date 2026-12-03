"use client";

import * as React from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";
import {
  LAB_STAGE_ORDER,
  type LabOrderStage,
} from "@/modules/laboratories/constants";
import type { LabTestOrder } from "@/modules/laboratories/service";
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

interface LaboratoryWorkspaceProps {
  initialOrders: LabTestOrder[];
  catalogue: Array<{
    code: string;
    name: string;
    sample: string;
    turnaroundHours: number;
    priceNgn: number;
  }>;
}

function getNextStage(current: LabOrderStage): LabOrderStage | null {
  const idx = LAB_STAGE_ORDER.indexOf(current);
  if (idx === -1 || idx >= LAB_STAGE_ORDER.length - 1) return null;
  return LAB_STAGE_ORDER[idx + 1];
}

export function LaboratoryWorkspace({
  initialOrders,
  catalogue,
}: LaboratoryWorkspaceProps) {
  const [orders, setOrders] = React.useState<LabTestOrder[]>(initialOrders);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  async function advanceOrder(order: LabTestOrder) {
    const nextStage = getNextStage(order.stage);
    if (!nextStage) return;

    setBusyId(order.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/laboratory/orders/${order.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStage,
          resultSummary:
            order.resultSummary ||
            "Within reference intervals; reviewed per laboratory SOP.",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrders((prev) =>
          prev.map((item) =>
            item.id === order.id
              ? {
                  ...item,
                  stage: data.stage,
                  authorisedBy: data.authorisedBy ?? item.authorisedBy,
                  updatedAt: data.updatedAt,
                }
              : item
          )
        );
        setFeedback(
          `Order ${order.barcode} transitioned to "${String(nextStage).replace("_", " ")}" and audit-logged.`
        );
      } else {
        setFeedback(data.error || "Unable to update order stage.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card id="orders">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-emerald-600" />
            Sample Tracking &amp; Authorised Result Release ({orders.length})
          </CardTitle>
          <CardDescription>
            Advance specimens through collection, processing, review, and
            authorised digital release directly to patient PHRs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedback && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              {feedback}
            </p>
          )}

          {orders.map((order) => {
            const nextStage = getNextStage(order.stage);
            return (
              <div
                key={order.id}
                className="rounded-xl border border-slate-200 p-4 space-y-3"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">
                        {order.testName}
                      </p>
                      <Badge variant="secondary">{order.barcode}</Badge>
                      <Badge
                        variant={
                          order.stage === "released"
                            ? "default"
                            : order.stage === "pending_review"
                              ? "warning"
                              : "info"
                        }
                        className="capitalize"
                      >
                        {order.stage.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Patient: <strong>{order.patientName}</strong> (
                      {order.eleehiaHealthId}) · Ordered by{" "}
                      {order.orderingDoctor} · Sample: {order.sampleType}
                    </p>
                  </div>

                  {nextStage ? (
                    <Button
                      size="sm"
                      disabled={busyId === order.id}
                      onClick={() => advanceOrder(order)}
                    >
                      {busyId === order.id
                        ? "Updating..."
                        : `Move to ${nextStage.replace("_", " ")}`}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Badge variant="default">
                      <ShieldCheck className="h-3 w-3" />
                      Released to Patient PHR
                    </Badge>
                  )}
                </div>

                {order.resultSummary && (
                  <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                    <strong>Result Summary:</strong> {order.resultSummary}
                  </p>
                )}

                <p className="text-[11px] text-slate-400">
                  Updated {formatClinicalDate(order.updatedAt, true)}
                  {order.authorisedBy ? ` · Signed off by ${order.authorisedBy}` : ""}
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card id="results">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-emerald-600" />
            Diagnostic Test Catalogue
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {catalogue.map((test) => (
            <div
              key={test.code}
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{test.name}</p>
                <p className="text-slate-500">
                  {test.code} · {test.sample} · TAT {test.turnaroundHours}h
                </p>
              </div>
              <p className="font-bold text-emerald-700">
                {formatNgn(test.priceNgn)}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
