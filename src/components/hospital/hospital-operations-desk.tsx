"use client";

import * as React from "react";
import {
  Activity,
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import type {
  HospitalDepartment,
  HospitalModuleToggle,
} from "@/modules/hospitals/service";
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
import { ToggleSwitch } from "@/components/ui/toggle-switch";

interface HospitalOperationsDeskProps {
  initialDepartments: HospitalDepartment[];
  initialModules: HospitalModuleToggle[];
}

/**
 * Live Supabase-backed Hospital Operations Desk:
 * - Facility Operations Assistant (aggregate capacity only, zero PHI)
 * - Persistent Department creation, pause/activate, and deletion
 * - Persistent Hospital Module toggles backed by `organisations.enabled_modules`
 */
export function HospitalOperationsDesk({
  initialDepartments,
  initialModules,
}: HospitalOperationsDeskProps) {
  const [departments, setDepartments] =
    React.useState<HospitalDepartment[]>(initialDepartments);
  const [modules, setModules] =
    React.useState<HospitalModuleToggle[]>(initialModules);

  const [deptName, setDeptName] = React.useState("");
  const [deptHead, setDeptHead] = React.useState("");
  const [deptCount, setDeptCount] = React.useState("4");
  const [addingDept, setAddingDept] = React.useState(false);
  const [busyDeptId, setBusyDeptId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  );
  const [savingModuleKey, setSavingModuleKey] = React.useState<string | null>(
    null
  );
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Facility Operations Assistant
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
    } catch {
      setOpsError("Network error while contacting operations assistant.");
    } finally {
      setOpsLoading(false);
    }
  }

  async function handleAddDepartment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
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
      if (!res.ok) {
        setError(data.error || "Unable to create department.");
        return;
      }
      setDepartments((prev) => [...prev, data as HospitalDepartment]);
      setDeptName("");
      setDeptHead("");
      setNotice(`Department "${(data as HospitalDepartment).name}" saved to Supabase.`);
    } catch {
      setError("Network error while creating department.");
    } finally {
      setAddingDept(false);
    }
  }

  async function handleToggleDepartment(dept: HospitalDepartment) {
    setError(null);
    setNotice(null);
    setBusyDeptId(dept.id);
    const nextActive = dept.status !== "active";
    try {
      const res = await fetch(`/api/hospital/departments/${dept.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update department.");
        return;
      }
      setDepartments((prev) =>
        prev.map((d) =>
          d.id === dept.id
            ? { ...d, status: (data.status as "active" | "paused") ?? (nextActive ? "active" : "paused") }
            : d
        )
      );
      setNotice(
        `${dept.name} is now ${nextActive ? "active" : "paused"}.`
      );
    } catch {
      setError("Network error while updating department.");
    } finally {
      setBusyDeptId(null);
    }
  }

  async function handleDeleteDepartment(dept: HospitalDepartment) {
    setError(null);
    setNotice(null);
    setBusyDeptId(dept.id);
    try {
      const res = await fetch(`/api/hospital/departments/${dept.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to remove department.");
        return;
      }
      setDepartments((prev) => prev.filter((d) => d.id !== dept.id));
      setConfirmDeleteId(null);
      setNotice(`Removed "${dept.name}".`);
    } catch {
      setError("Network error while removing department.");
    } finally {
      setBusyDeptId(null);
    }
  }

  async function handleToggleModule(mod: HospitalModuleToggle, nextEnabled: boolean) {
    setError(null);
    setNotice(null);
    setSavingModuleKey(mod.key);

    // Optimistic update with rollback on failure
    setModules((prev) =>
      prev.map((m) => (m.key === mod.key ? { ...m, enabled: nextEnabled } : m))
    );

    try {
      const res = await fetch("/api/hospital/modules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleKey: mod.key, enabled: nextEnabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModules((prev) =>
          prev.map((m) =>
            m.key === mod.key ? { ...m, enabled: !nextEnabled } : m
          )
        );
        setError(data.error || "Unable to save module setting.");
        return;
      }
      if (Array.isArray(data.modules)) {
        setModules(data.modules as HospitalModuleToggle[]);
      }
      setNotice(`${mod.label} ${nextEnabled ? "enabled" : "disabled"}.`);
    } catch {
      setModules((prev) =>
        prev.map((m) =>
          m.key === mod.key ? { ...m, enabled: !nextEnabled } : m
        )
      );
      setError("Network error while saving module setting.");
    } finally {
      setSavingModuleKey(null);
    }
  }

  return (
    <div className="space-y-6">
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

      {/* Facility Operations Assistant */}
      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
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
            >
              {opsLoading && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {opsLoading ? "Summarising..." : "Summarise"}
            </Button>
          </form>
          {opsError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {opsError}
            </p>
          )}
          {opsAnswer && (
            <p className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/50 p-3.5 text-xs leading-relaxed text-slate-800">
              {opsAnswer}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Departments Manager */}
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Departments &amp; Daily Capacity ({departments.length})
            </CardTitle>
            <CardDescription>
              Saved directly to your facility profile in Supabase
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            {departments.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No departments configured yet. Add your first clinical
                department below.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {departments.map((dept) => {
                  const isBusy = busyDeptId === dept.id;
                  const isConfirming = confirmDeleteId === dept.id;
                  return (
                    <div
                      key={dept.id}
                      className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-950">
                            {dept.name}
                          </p>
                          <Badge
                            variant={
                              dept.status === "active" ? "default" : "warning"
                            }
                            className="capitalize"
                          >
                            {dept.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          Lead: {dept.headName} · {dept.activeClinicians}{" "}
                          clinicians · {dept.dailyCapacity} daily slots
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => void handleToggleDepartment(dept)}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : dept.status === "active" ? (
                            <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {dept.status === "active" ? "Pause" : "Activate"}
                        </Button>

                        {isConfirming ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={isBusy}
                              onClick={() => void handleDeleteDepartment(dept)}
                            >
                              Remove
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(dept.id)}
                            aria-label={`Remove ${dept.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add Department Form */}
            <form
              onSubmit={handleAddDepartment}
              className="space-y-3 border-t border-slate-100 bg-[#FAFBF9] p-5 sm:p-6"
            >
              <p className="text-xs font-semibold text-slate-800">
                Add Clinical Department
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input
                  required
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="Department (e.g. Pediatrics)"
                />
                <Input
                  required
                  value={deptHead}
                  onChange={(e) => setDeptHead(e.target.value)}
                  placeholder="Department Lead"
                />
                <Input
                  required
                  type="number"
                  min={1}
                  max={200}
                  value={deptCount}
                  onChange={(e) => setDeptCount(e.target.value)}
                  placeholder="Clinicians"
                />
              </div>
              <Button type="submit" size="sm" disabled={addingDept}>
                {addingDept ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {addingDept ? "Saving..." : "Add Department"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Persistent Hospital Module Toggles */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Active Facility Modules
            </CardTitle>
            <CardDescription>
              Enable or disable native Eleehia workflows for your facility
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {modules.map((mod) => (
              <div
                key={mod.key}
                className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6"
              >
                <div className="space-y-0.5">
                  <label
                    htmlFor={`hospital-module-${mod.key}`}
                    className="cursor-pointer text-sm font-semibold text-slate-900"
                  >
                    {mod.label}
                  </label>
                  <p className="text-xs leading-relaxed text-slate-500">
                    {mod.description}
                  </p>
                </div>
                <ToggleSwitch
                  id={`hospital-module-${mod.key}`}
                  checked={mod.enabled}
                  disabled={savingModuleKey === mod.key}
                  onChange={(next) => void handleToggleModule(mod, next)}
                  ariaLabel={mod.label}
                  className="mt-0.5"
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
