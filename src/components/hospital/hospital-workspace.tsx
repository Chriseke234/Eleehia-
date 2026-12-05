"use client";

import * as React from "react";
import {
  Building2,
  CheckCircle2,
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

interface HospitalWorkspaceProps {
  initialDepartments: HospitalDepartment[];
  staff: HospitalStaffMember[];
  initialModules: HospitalModuleToggle[];
  integrations: ConnectIntegrationItem[];
}

export function HospitalWorkspace({
  initialDepartments,
  staff,
  initialModules,
  integrations,
}: HospitalWorkspaceProps) {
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

  return (
    <div className="space-y-6">
      {/* Hospital Operational Insights Assistant */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
            Clinic Operations Summary Assistant
          </CardTitle>
          <CardDescription>
            Ask plain-English questions about your facility&apos;s departments,
            staffing, and capacity. Individual patient records are never
            accessible here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleAskHospitalOps} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={opsQuestion}
              onChange={(e) => setOpsQuestion(e.target.value)}
              placeholder="e.g. Summarise our active departments and daily capacity"
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={opsLoading || !opsQuestion.trim()}
              className="bg-[#2E6B4E] hover:bg-[#24553E]"
            >
              {opsLoading ? "Summarising..." : "Ask"}
            </Button>
          </form>
          {opsError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {opsError}
            </p>
          )}
          {opsAnswer && (
            <p className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 p-3.5 text-xs leading-relaxed text-slate-800">
              {opsAnswer}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Native Departments */}
      <Card id="departments">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-600" />
            Hospital Departments &amp; Capacity ({departments.length})
          </CardTitle>
          <CardDescription>
            Configure departments natively on Eleehia without requiring external
            hospital software.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 md:grid-cols-3">
            {departments.map((dept) => (
              <div
                key={dept.id}
                className="rounded-xl border border-slate-200 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm text-slate-900">
                    {dept.name}
                  </p>
                  <Badge variant="default">{dept.status}</Badge>
                </div>
                <p className="text-xs text-slate-500">Lead: {dept.headName}</p>
                <p className="text-xs text-slate-600">
                  {dept.activeClinicians} clinicians · {dept.dailyCapacity} daily slots
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddDepartment}
            className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
          >
            <Input
              required
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder="New department name (e.g. Ophthalmology)"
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
              className="sm:col-span-1"
            />
            <Button type="submit" disabled={addingDept} className="sm:col-span-2">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Institutional Modules & Staff */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-600" />
              Enabled Institutional Modules
            </CardTitle>
            <CardDescription>
              Adapt Eleehia for a small clinic or a multi-specialty hospital.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {modules.map((mod) => (
              <div
                key={mod.key}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {mod.label}
                  </p>
                  <p className="text-xs text-slate-500">{mod.description}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={mod.enabled ? "default" : "outline"}
                  onClick={() => toggleModule(mod.key)}
                >
                  {mod.enabled ? "Enabled" : "Disabled"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card id="staff">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              Verified Clinical Staff
            </CardTitle>
            <CardDescription>
              Organisational membership is scoped by role and never grants
              unconsented access to patient records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {staff.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {member.fullName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {member.role} · {member.department}
                  </p>
                </div>
                <Badge variant="secondary">{member.credential}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Eleehia Connect Integration Capability Matrix */}
      <Card id="connect">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="h-5 w-5 text-emerald-600" />
            Eleehia Connect — External System Capability Matrix
          </CardTitle>
          <CardDescription>
            Optional integration adapters with server-side encrypted credentials
            and audited sync logs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {integrations.map((conn) => (
            <div
              key={conn.id}
              className="rounded-xl border border-slate-200 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    {conn.systemName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {conn.organisationName} · Protocol:{" "}
                    <strong>{conn.protocol.toUpperCase()}</strong> · Last sync{" "}
                    {formatClinicalDate(conn.lastSyncedAt, true)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={syncingId === conn.id}
                  onClick={() => triggerSync(conn.id, "lab_results")}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {syncingId === conn.id ? "Syncing..." : "Test Lab Sync"}
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {Object.entries(conn.capabilities).map(([cap, supported]) => (
                  <Badge
                    key={cap}
                    variant={supported ? "default" : "secondary"}
                  >
                    {cap.replace("_", " ")}:{" "}
                    {supported ? "Supported" : "Unavailable"}
                  </Badge>
                ))}
              </div>
            </div>
          ))}

          {syncMessage && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              {syncMessage}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
