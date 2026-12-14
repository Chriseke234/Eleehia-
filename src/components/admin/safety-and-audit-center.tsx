"use client";

import * as React from "react";
import {
  Activity,
  Download,
  Loader2,
  Network,
  RefreshCw,
  Search,
} from "lucide-react";
import type {
  AISafetyEventItem,
  AuditLogSummaryItem,
} from "@/modules/administration/service";
import type { ConnectIntegrationItem } from "@/modules/integrations/service";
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
import { SelectDropdown } from "@/components/ui/select-dropdown";

interface SafetyAndAuditCenterProps {
  initialSafetyEvents: AISafetyEventItem[];
  initialAuditLogs: AuditLogSummaryItem[];
  integrations: ConnectIntegrationItem[];
}

const SEVERITY_OPTIONS = [
  { value: "all", label: "All severities" },
  { value: "urgent_care_escalation", label: "Urgent care escalations" },
  { value: "warning", label: "Warnings" },
  { value: "info", label: "Informational" },
] as const;

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

/**
 * Filterable Clinical Safety Monitor, Platform Audit Trail (with live refresh
 * and metadata-only CSV export), and Eleehia Connect Integration Health.
 */
export function SafetyAndAuditCenter({
  initialSafetyEvents,
  initialAuditLogs,
  integrations,
}: SafetyAndAuditCenterProps) {
  const [safetyEvents, setSafetyEvents] = React.useState(initialSafetyEvents);
  const [auditLogs, setAuditLogs] = React.useState(initialAuditLogs);
  const [severityFilter, setSeverityFilter] = React.useState("all");
  const [auditQuery, setAuditQuery] = React.useState("");
  const [refreshing, setRefreshing] = React.useState(false);
  const [syncingId, setSyncingId] = React.useState<string | null>(null);
  const [syncMessage, setSyncMessage] = React.useState<string | null>(null);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/audit", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.aiSafetyEvents)) {
        setSafetyEvents(data.aiSafetyEvents);
      }
      if (Array.isArray(data.auditLogs)) {
        setAuditLogs(data.auditLogs);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function runSync(integrationId: string) {
    setSyncingId(integrationId);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/integrations/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ integrationId, capability: "lab_results" }),
      });
      const data = await res.json();
      setSyncMessage(res.ok ? data.message : data.error || "Sync failed.");
    } catch {
      setSyncMessage("Network error while running integration sync.");
    } finally {
      setSyncingId(null);
    }
  }

  const filteredSafety = React.useMemo(() => {
    if (severityFilter === "all") return safetyEvents;
    return safetyEvents.filter((e) => e.severity === severityFilter);
  }, [safetyEvents, severityFilter]);

  const filteredAudits = React.useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.actorRole.toLowerCase().includes(q) ||
        l.accessContext.toLowerCase().includes(q) ||
        l.resourceType.toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  function handleExportAuditCsv() {
    const header = ["Timestamp", "Action", "Resource", "Actor Role", "Access Context"];
    const rows = filteredAudits.map((log) => [
      escapeCsvCell(log.createdAt),
      escapeCsvCell(log.action),
      escapeCsvCell(log.resourceType),
      escapeCsvCell(log.actorRole),
      escapeCsvCell(log.accessContext),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `eleehia-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={refreshing}
          onClick={() => void handleRefresh()}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
            aria-hidden="true"
          />
          Refresh Live Logs
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={filteredAudits.length === 0}
          onClick={handleExportAuditCsv}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Audit CSV
        </Button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* Clinical Safety Monitor */}
        <Card>
          <CardHeader className="space-y-3 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Clinical Safety Monitor ({filteredSafety.length})
              </CardTitle>
              <CardDescription>
                De-identified safety guardrail triggers across patient and
                clinical tools.
              </CardDescription>
            </div>
            <SelectDropdown
              size="sm"
              value={severityFilter}
              onChange={setSeverityFilter}
              ariaLabel="Filter safety events by severity"
              options={SEVERITY_OPTIONS}
            />
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {filteredSafety.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No safety events match this filter.
              </div>
            ) : (
              filteredSafety.map((evt) => (
                <div
                  key={evt.id}
                  className="space-y-1.5 px-5 py-4 text-xs sm:px-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        evt.severity === "urgent_care_escalation"
                          ? "destructive"
                          : evt.severity === "warning"
                            ? "warning"
                            : "info"
                      }
                    >
                      {evt.severity.replace(/_/g, " ")}
                    </Badge>
                    <span className="clinical-mono text-[11px] text-slate-400">
                      {formatClinicalDate(evt.createdAt, true)}
                    </span>
                  </div>
                  <p className="font-semibold capitalize text-slate-900">
                    {evt.triggerCategory.replace(/_/g, " ")}
                  </p>
                  <p className="text-slate-600">{evt.actionTaken}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Platform Audit Trail */}
        <Card>
          <CardHeader className="space-y-3 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base">
                Platform Audit Trail ({filteredAudits.length})
              </CardTitle>
              <CardDescription>
                Metadata-only governance ledger (never displays raw PHI).
              </CardDescription>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Filter by action, role, or access context..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
              />
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {filteredAudits.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No audit events match your search.
              </div>
            ) : (
              filteredAudits.map((log) => (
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

      {/* Eleehia Connect Integration Health */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Network className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Eleehia Connect — Integration Health
          </CardTitle>
          <CardDescription>
            Live EHR, laboratory, and pharmacy protocol adapters.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {syncMessage && (
            <div className="px-5 py-3 sm:px-6">
              <p className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3 py-2 text-xs font-medium text-[#1D4E38]">
                {syncMessage}
              </p>
            </div>
          )}
          {integrations.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              No Eleehia Connect external adapters configured yet.
            </div>
          ) : (
            integrations.map((conn) => {
              const isSyncing = syncingId === conn.id;
              return (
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
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isSyncing}
                    onClick={() => void runSync(conn.id)}
                  >
                    {isSyncing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isSyncing ? "Syncing..." : "Run Health Sync"}
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
