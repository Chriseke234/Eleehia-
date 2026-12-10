"use client";

import * as React from "react";
import {
  Activity,
  CheckCircle2,
  Landmark,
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
import type { PlatformFinancialSummary } from "@/modules/commercial/reporting";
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
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { AdminGovernanceAndFinance } from "@/components/admin/admin-governance-and-finance";

interface AdminWorkspaceProps {
  initialQueue: VerificationQueueItem[];
  aiSafetyEvents: AISafetyEventItem[];
  auditLogs: AuditLogSummaryItem[];
  integrations: ConnectIntegrationItem[];
  governance?: {
    financialSummary: PlatformFinancialSummary | null;
    canProvisionAdmins: boolean;
    isSuperAdminUser: boolean;
  };
}

type AdminTab = "verifications" | "governance" | "audit";

export function AdminWorkspace({
  initialQueue,
  aiSafetyEvents,
  auditLogs,
  integrations,
  governance,
}: AdminWorkspaceProps) {
  const [activeTab, setActiveTab] = React.useState<AdminTab>("verifications");
  const [queue, setQueue] = React.useState(initialQueue);
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "pending" | "verified" | "rejected"
  >("all");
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

  const pendingCount = queue.filter((q) => q.status !== "verified" && q.status !== "rejected").length;
  const filteredQueue =
    statusFilter === "all"
      ? queue
      : queue.filter((q) =>
          statusFilter === "pending"
            ? q.status !== "verified" && q.status !== "rejected"
            : q.status === statusFilter
        );

  const tabs = [
    {
      id: "verifications" as const,
      label: "Verification Queue",
      count: pendingCount,
      icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
    },
    ...(governance
      ? [
          {
            id: "governance" as const,
            label: "Finance & Governance",
            icon: <Landmark className="h-4 w-4" aria-hidden="true" />,
          },
        ]
      : []),
    {
      id: "audit" as const,
      label: "Safety, Audit & Connect",
      count: aiSafetyEvents.length + auditLogs.length,
      icon: <Activity className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Subtle Clinical Privacy Boundary Strip */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/50 px-4 py-3 text-xs text-amber-950">
        <Lock
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <p>
          <strong>Clinical Privacy Boundary Enforced:</strong> Platform
          administration permissions never grant automatic access to patient
          clinical records or personal health documents.
        </p>
      </div>

      <WorkspaceTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Admin workspace sections"
      />

      {activeTab === "verifications" && (
        <Card id="verifications">
          <CardHeader className="flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Institutional &amp; Professional Verification Queue
              </CardTitle>
              <CardDescription>
                Review MDCN, HEFAMAA, MLSCN, and PCN credentials before enabling
                clinical workflows
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFBF9] p-0.5">
              {(["all", "pending", "verified", "rejected"] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                      statusFilter === status
                        ? "bg-white text-slate-950 shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {feedback && (
              <div className="border-b border-slate-100 px-5 py-3 sm:px-6">
                <p className="flex items-center gap-2 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3 py-2 text-xs font-medium text-[#1D4E38]">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  {feedback}
                </p>
              </div>
            )}

            <div className="divide-y divide-slate-100">
              {filteredQueue.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No verification requests match this filter.
                </div>
              ) : (
                filteredQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-950">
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
                        {item.regulatoryBody}:{" "}
                        <strong className="clinical-mono text-slate-800">
                          {item.credentialNumber}
                        </strong>{" "}
                        · {item.state} · Submitted{" "}
                        {formatClinicalDate(item.submittedAt)}
                      </p>
                      {item.reviewNotes && (
                        <p className="text-xs text-slate-600">
                          {item.reviewNotes}
                        </p>
                      )}
                    </div>

                    {item.status !== "verified" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          className="bg-[#2E6B4E] hover:bg-[#24553E]"
                          disabled={busyId === item.id}
                          onClick={() => decideVerification(item, "verified")}
                        >
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === item.id}
                          onClick={() => decideVerification(item, "rejected")}
                        >
                          <XCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "governance" && governance && (
        <AdminGovernanceAndFinance
          financialSummary={governance.financialSummary}
          canProvisionAdmins={governance.canProvisionAdmins}
          isSuperAdminUser={governance.isSuperAdminUser}
        />
      )}

      {activeTab === "audit" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2 items-start">
            {/* Clinical Safety Monitor */}
            <Card id="ai-safety">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Activity
                    className="h-4 w-4 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  Clinical Safety Monitor
                </CardTitle>
                <CardDescription>
                  De-identified safety guardrail triggers across patient and
                  clinical tools
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {aiSafetyEvents.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">
                    No safety events recorded.
                  </div>
                ) : (
                  aiSafetyEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="space-y-1.5 px-5 py-4 text-xs sm:px-6"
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
                        <span className="clinical-mono text-[11px] text-slate-400">
                          {formatClinicalDate(evt.createdAt, true)}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900">
                        {evt.triggerCategory.replace(/_/g, " ")}
                      </p>
                      <p className="text-slate-600">{evt.actionTaken}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Platform Audit Trail */}
            <Card id="audit">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle>Platform Audit Trail</CardTitle>
                <CardDescription>
                  Metadata-only access &amp; governance ledger (never displays
                  raw PHI)
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {auditLogs.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">
                    No audit events logged yet.
                  </div>
                ) : (
                  auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                    >
                      <div className="min-w-0">
                        <p className="clinical-mono truncate font-semibold text-slate-900">
                          {log.action}
                        </p>
                        <p className="truncate text-slate-500">
                          {log.actorRole} · {log.accessContext}
                        </p>
                      </div>
                      <span className="clinical-mono shrink-0 text-[11px] text-slate-400">
                        {formatClinicalDate(log.createdAt, true)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Eleehia Connect Health */}
          <Card id="integrations">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <Network
                  className="h-4 w-4 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Eleehia Connect — Integration Health
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {syncMessage && (
                <div className="px-5 py-3 sm:px-6">
                  <p className="rounded-lg border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3 py-2 text-xs font-medium text-[#1D4E38]">
                    {syncMessage}
                  </p>
                </div>
              )}
              {integrations.map((conn) => (
                <div
                  key={conn.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 text-xs sm:flex-row sm:items-center sm:px-6"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      {conn.organisationName} — {conn.systemName}
                    </p>
                    <p className="text-slate-500">
                      Protocol:{" "}
                      <span className="clinical-mono font-medium text-slate-700">
                        {conn.protocol.toUpperCase()}
                      </span>{" "}
                      · Credentials Encrypted · Last sync{" "}
                      {formatClinicalDate(conn.lastSyncedAt, true)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => runSync(conn.id)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Run Health Sync
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
