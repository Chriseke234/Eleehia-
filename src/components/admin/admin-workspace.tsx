"use client";

import * as React from "react";
import {
  Activity,
  CheckCircle2,
  Lock,
  Network,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  AISafetyEventItem,
  AuditLogSummaryItem,
  VerificationQueueItem,
} from "@/modules/administration/service";
import type { ConnectIntegrationItem } from "@/modules/integrations/service";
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

interface AdminWorkspaceProps {
  initialQueue: VerificationQueueItem[];
  aiSafetyEvents: AISafetyEventItem[];
  auditLogs: AuditLogSummaryItem[];
  integrations: ConnectIntegrationItem[];
}

export function AdminWorkspace({
  initialQueue,
  aiSafetyEvents,
  auditLogs,
  integrations,
}: AdminWorkspaceProps) {
  const [queue, setQueue] = React.useState(initialQueue);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [syncMessage, setSyncMessage] = React.useState<string | null>(null);

  async function decideVerification(
    item: VerificationQueueItem,
    decision: "verified" | "rejected"
  ) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/verifications/${item.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reviewNotes:
            decision === "verified"
              ? `${item.regulatoryBody} credential ${item.credentialNumber} verified.`
              : `Additional ${item.regulatoryBody} documentation requested.`,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: data.status, reviewNotes: data.reviewNotes }
              : q
          )
        );
        setFeedback(
          `${item.entityName} marked as "${decision}" and recorded in audit logs.`
        );
      } else {
        setFeedback(data.error || "Unable to process verification decision.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function runSync(integrationId: string) {
    setSyncMessage(null);
    const res = await fetch("/api/integrations/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ integrationId, capability: "lab_results" }),
    });
    const data = await res.json();
    setSyncMessage(res.ok ? data.message : data.error || "Sync failed.");
  }

  return (
    <div className="space-y-6">
      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="p-4 flex items-start gap-3 text-xs text-amber-950">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>Clinical Privacy Boundary Enforced:</strong> Platform
            administration permissions do not grant automatic access to patient
            clinical records or personal health documents.
          </p>
        </CardContent>
      </Card>

      {/* Verification Queue */}
      <Card id="verifications">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Institutional &amp; Professional Verification Queue
          </CardTitle>
          <CardDescription>
            Approve or reject MDCN, HEFAMAA, MLSCN, and PCN credentials before
            enabling discovery and clinical workflows.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {feedback && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              {feedback}
            </p>
          )}

          {queue.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">
                    {item.entityName}
                  </p>
                  <Badge variant="secondary" className="capitalize">
                    {item.targetType}
                  </Badge>
                  <Badge
                    variant={
                      item.status === "verified"
                        ? "default"
                        : item.status === "rejected"
                          ? "destructive"
                          : "warning"
                    }
                    className="capitalize"
                  >
                    {item.status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {item.regulatoryBody}: <strong>{item.credentialNumber}</strong>{" "}
                  · {item.state} · Submitted {formatClinicalDate(item.submittedAt)}
                </p>
                {item.reviewNotes && (
                  <p className="text-xs text-slate-600">{item.reviewNotes}</p>
                )}
              </div>

              {item.status !== "verified" && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => decideVerification(item, "verified")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === item.id}
                    onClick={() => decideVerification(item, "rejected")}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* AI Safety Monitor + Audit Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card id="ai-safety">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-600" />
              Eleehia AI Safety Monitor
            </CardTitle>
            <CardDescription>
              De-identified safety guardrail triggers across Eleehia AI
              (`eleehia-med-v1`).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {aiSafetyEvents.map((evt) => (
              <div
                key={evt.id}
                className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      evt.severity === "urgent_care_escalation"
                        ? "destructive"
                        : "info"
                    }
                  >
                    {evt.severity.replace(/_/g, " ")}
                  </Badge>
                  <span className="text-[11px] text-slate-400">
                    {formatClinicalDate(evt.createdAt, true)}
                  </span>
                </div>
                <p className="font-semibold text-slate-900">
                  {evt.triggerCategory.replace(/_/g, " ")}
                </p>
                <p className="text-slate-600">{evt.actionTaken}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card id="audit">
          <CardHeader>
            <CardTitle>Platform Audit Trail</CardTitle>
            <CardDescription>
              Metadata-only access &amp; governance events (never displays raw
              PHI).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{log.action}</p>
                  <p className="text-slate-500">
                    {log.actorRole} · {log.accessContext}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400">
                  {formatClinicalDate(log.createdAt, true)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Eleehia Connect Health */}
      <Card id="integrations">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="h-5 w-5 text-emerald-600" />
            Eleehia Connect — Integration Health
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {syncMessage && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              {syncMessage}
            </p>
          )}
          {integrations.map((conn) => (
            <div
              key={conn.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">
                  {conn.organisationName} — {conn.systemName}
                </p>
                <p className="text-slate-500">
                  Protocol: {conn.protocol.toUpperCase()} · Credentials Encrypted ·
                  Last sync {formatClinicalDate(conn.lastSyncedAt, true)}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => runSync(conn.id)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Run Health Sync
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
