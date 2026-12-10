"use client";

import * as React from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Network,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  HospitalDepartment,
  HospitalModuleToggle,
  HospitalStaffMember,
} from "@/modules/hospitals/service";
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
import { Input } from "@/components/ui/input";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import {
  HospitalCommercialPanel,
  type HospitalPlanOption,
} from "@/components/hospital/hospital-commercial-panel";

interface HospitalWorkspaceProps {
  initialDepartments: HospitalDepartment[];
  staff: HospitalStaffMember[];
  initialModules: HospitalModuleToggle[];
  integrations: ConnectIntegrationItem[];
  commercial?: {
    activePlanName: string | null;
    subscriptionStatus: string | null;
    availablePlans: HospitalPlanOption[];
    unsettledSettlementsNgn: number;
    completedSettlementsNgn: number;
    activeAffiliatedDoctorsCount: number;
  };
}

type HospitalTab = "operations" | "modules" | "commercial";

export function HospitalWorkspace({
  initialDepartments,
  staff,
  initialModules,
  integrations,
  commercial,
}: HospitalWorkspaceProps) {
  const [activeTab, setActiveTab] = React.useState<HospitalTab>("operations");
  const [departments, setDepartments] =
    React.useState<HospitalDepartment[]>(initialDepartments);
  const [modules, setModules] =
    React.useState<HospitalModuleToggle[]>(initialModules);

  const [deptName, setDeptName] = React.useState("");
  const [deptHead, setDeptHead] = React.useState("");
  const [deptCount, setDeptCount] = React.useState("4");
  const [addingDept, setAddingDept] = React.useState(false);

  const [syncMessage, setSyncMessage] = React.useState<string | null>(null);
  const [syncingId, setSyncingId] = React.useState<string | null>(null);

  const [opsQuestion, setOpsQuestion] = React.useState("");
  const [opsAnswer, setOpsAnswer] = React.useState<string | null>(null);
  const [opsError, setOpsError] = React.useState<string | null>(null);
  const [opsLoading, setOpsLoading] = React.useState(false);

  async function handleAskHospitalOps(e: React.FormEvent) {
    e.preventDefault();
    if (!opsQuestion.trim()) return;
    setOpsLoading(true);
    setOpsError(null);
    setOpsAnswer(null);
    try {
      const res = await fetch("/api/ai/hospital-intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: opsQuestion }),
      });
      const data = await res.json();
      if (res.ok) {
        setOpsAnswer(data.summary as string);
      } else {
        setOpsError(data.error || "Unable to summarise clinic activity.");
      }
    } finally {
      setOpsLoading(false);
    }
  }

  async function handleAddDepartment(e: React.FormEvent) {
    e.preventDefault();
    setAddingDept(true);
    try {
      const res = await fetch("/api/hospital/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: deptName,
          headName: deptHead,
          activeClinicians: Number(deptCount),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setDepartments((prev) => [...prev, data as HospitalDepartment]);
        setDeptName("");
        setDeptHead("");
      }
    } finally {
      setAddingDept(false);
    }
  }

  function toggleModule(key: string) {
    setModules((prev) =>
      prev.map((m) => (m.key === key ? { ...m, enabled: !m.enabled } : m))
    );
  }

  async function triggerSync(integrationId: string, capability: string) {
    setSyncingId(integrationId);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/integrations/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ integrationId, capability }),
      });
      const data = await res.json();
      if (res.ok) {
        setSyncMessage(data.message);
      } else {
        setSyncMessage(data.error || "Sync failed.");
      }
    } finally {
      setSyncingId(null);
    }
  }

  const tabs = [
    {
      id: "operations" as const,
      label: "Operations & Staff",
      count: departments.length,
      icon: <Building2 className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "modules" as const,
      label: "Modules & Connect",
      count: integrations.length,
      icon: <Network className="h-4 w-4" aria-hidden="true" />,
    },
    ...(commercial
      ? [
          {
            id: "commercial" as const,
            label: "Plans & Settlements",
            icon: <CreditCard className="h-4 w-4" aria-hidden="true" />,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <WorkspaceTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Hospital workspace sections"
      />

      {activeTab === "operations" && (
        <div className="space-y-6">
          {/* Compact Operational Insights Bar */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Facility Operations Assistant
                </p>
                <span className="text-[11px] text-slate-500">
                  Aggregate capacity only · Zero patient PHI access
                </span>
              </div>
              <form
                onSubmit={handleAskHospitalOps}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Input
                  value={opsQuestion}
                  onChange={(e) => setOpsQuestion(e.target.value)}
                  placeholder="Ask about department staffing, active capacity, or operational readiness..."
                  className="flex-1"
                />
                <Button
                  type="submit"
                  disabled={opsLoading || !opsQuestion.trim()}
                  className="bg-[#2E6B4E] hover:bg-[#24553E]"
                >
                  {opsLoading ? "Summarising..." : "Summarise"}
                </Button>
              </form>
              {opsError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  {opsError}
                </p>
              )}
              {opsAnswer && (
                <p className="rounded-lg border border-[#C6DFD2] bg-[#EAF3EE]/50 p-3.5 text-xs leading-relaxed text-slate-800">
                  {opsAnswer}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Asymmetric 2-Column Operations Ledger: Departments + Clinical Staff */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <Card id="departments" className="lg:col-span-7">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Building2
                    className="h-4 w-4 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  Departments &amp; Daily Capacity ({departments.length})
                </CardTitle>
                <CardDescription>
                  Native department configuration without external hospital
                  software
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                  {departments.map((dept) => (
                    <div
                      key={dept.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-slate-950">
                          {dept.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Lead: {dept.headName}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="clinical-mono tabular-nums text-xs text-slate-600">
                          {dept.activeClinicians} clinicians · {dept.dailyCapacity}{" "}
                          slots/day
                        </span>
                        <Badge variant="default">{dept.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddDepartment}
                  className="grid gap-2.5 border-t border-slate-100 bg-[#FAFBF9] p-4 sm:grid-cols-12 sm:px-6"
                >
                  <Input
                    required
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    placeholder="New department (e.g. Ophthalmology)"
                    className="sm:col-span-5"
                  />
                  <Input
                    required
                    value={deptHead}
                    onChange={(e) => setDeptHead(e.target.value)}
                    placeholder="Department lead"
                    className="sm:col-span-4"
                  />
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={deptCount}
                    onChange={(e) => setDeptCount(e.target.value)}
                    aria-label="Active clinicians"
                    className="sm:col-span-1"
                  />
                  <Button
                    type="submit"
                    disabled={addingDept}
                    className="bg-[#2E6B4E] hover:bg-[#24553E] sm:col-span-2"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card id="staff" className="lg:col-span-5">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Users
                    className="h-4 w-4 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  Verified Clinical Staff ({staff.length})
                </CardTitle>
                <CardDescription>
                  Role-scoped membership — never grants unconsented patient
                  record access
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {staff.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">
                    No clinical staff linked yet.
                  </div>
                ) : (
                  staff.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950">
                          {member.fullName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {member.role} · {member.department}
                        </p>
                      </div>
                      <Badge variant="secondary" className="clinical-mono shrink-0">
                        {member.credential}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "modules" && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Institutional Modules */}
          <Card className="lg:col-span-5">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <Settings
                  className="h-4 w-4 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Institutional Modules
              </CardTitle>
              <CardDescription>
                Tailor workflows for a single clinic or multi-specialty hospital
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {modules.map((mod) => (
                <div
                  key={mod.key}
                  className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-slate-950">
                      {mod.label}
                    </p>
                    <p className="text-xs text-slate-500">{mod.description}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={mod.enabled ? "default" : "outline"}
                    className={
                      mod.enabled ? "bg-[#2E6B4E] hover:bg-[#24553E]" : undefined
                    }
                    onClick={() => toggleModule(mod.key)}
                  >
                    {mod.enabled ? "Enabled" : "Disabled"}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Eleehia Connect Integration Capability Matrix */}
          <Card id="connect" className="lg:col-span-7">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <Network
                  className="h-4 w-4 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Eleehia Connect — External System Matrix
              </CardTitle>
              <CardDescription>
                Server-side encrypted integration adapters with audited sync
                logs
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {integrations.map((conn) => (
                <div key={conn.id} className="space-y-3 px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        {conn.systemName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {conn.organisationName} ·{" "}
                        <span className="clinical-mono font-medium text-slate-700">
                          {conn.protocol.toUpperCase()}
                        </span>{" "}
                        · Last sync {formatClinicalDate(conn.lastSyncedAt, true)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={syncingId === conn.id}
                      onClick={() => triggerSync(conn.id, "lab_results")}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {syncingId === conn.id ? "Syncing..." : "Test Lab Sync"}
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(conn.capabilities).map(
                      ([cap, supported]) => (
                        <Badge
                          key={cap}
                          variant={supported ? "default" : "secondary"}
                        >
                          {cap.replace("_", " ")}:{" "}
                          {supported ? "Supported" : "Unavailable"}
                        </Badge>
                      )
                    )}
                  </div>
                </div>
              ))}

              {syncMessage && (
                <div className="px-5 py-3.5 sm:px-6">
                  <p className="flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-3 text-xs font-medium text-[#1D4E38]">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                      aria-hidden="true"
                    />
                    {syncMessage}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "commercial" && commercial && (
        <HospitalCommercialPanel
          activePlanName={commercial.activePlanName}
          subscriptionStatus={commercial.subscriptionStatus}
          availablePlans={commercial.availablePlans}
          unsettledSettlementsNgn={commercial.unsettledSettlementsNgn}
          completedSettlementsNgn={commercial.completedSettlementsNgn}
          activeAffiliatedDoctorsCount={commercial.activeAffiliatedDoctorsCount}
        />
      )}
    </div>
  );
}
