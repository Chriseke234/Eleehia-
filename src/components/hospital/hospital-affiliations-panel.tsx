"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  Search,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  FacilityStaffInvitation,
  HospitalDoctorAffiliation,
  HospitalStaffMember,
} from "@/modules/hospitals/service";
import { FACILITY_STAFF_ROLE_OPTIONS } from "@/modules/professionals/cadres";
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
import { Input } from "@/components/ui/input";
import { SelectDropdown } from "@/components/ui/select-dropdown";

interface HospitalAffiliationsPanelProps {
  affiliations: HospitalDoctorAffiliation[];
  staff: HospitalStaffMember[];
  initialInvitations?: FacilityStaffInvitation[];
}

type AffFilter = "all" | "active" | "pending";

/**
 * Manages live doctor affiliations, internal care team roster, and
 * invite-only onboarding for facility-employed healthcare workers
 * (nurses, ward staff, lab techs, pharmacy techs, front desk).
 */
export function HospitalAffiliationsPanel({
  affiliations,
  staff,
  initialInvitations = [],
}: HospitalAffiliationsPanelProps) {
  const [affFilter, setAffFilter] = React.useState<AffFilter>("all");
  const [staffQuery, setStaffQuery] = React.useState("");

  // Facility staff invitations state
  const [invitations, setInvitations] =
    React.useState<FacilityStaffInvitation[]>(initialInvitations);
  const [inviteName, setInviteName] = React.useState("");
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState("hospital_staff");
  const [inviteJobTitle, setInviteJobTitle] = React.useState("");
  const [inviteDept, setInviteDept] = React.useState("General Operations");
  const [inviting, setInviting] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleInviteStaff(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setInviting(true);

    try {
      const res = await fetch("/api/hospital/staff-invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: inviteName,
          email: inviteEmail,
          staffRole: inviteRole,
          jobTitle: inviteJobTitle,
          department: inviteDept,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send staff invitation.");
        return;
      }
      if (data.invitation) {
        setInvitations((prev) => [
          data.invitation as FacilityStaffInvitation,
          ...prev,
        ]);
      }
      setNotice(`Invitation created for ${inviteName} (${inviteJobTitle}).`);
      setInviteName("");
      setInviteEmail("");
      setInviteJobTitle("");
    } catch {
      setError("Network error while creating staff invitation.");
    } finally {
      setInviting(false);
    }
  }

  async function handleRevokeInvite(inv: FacilityStaffInvitation) {
    setError(null);
    setNotice(null);
    setRevokingId(inv.id);
    try {
      const res = await fetch(`/api/hospital/staff-invites/${inv.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to revoke invitation.");
        return;
      }
      setInvitations((prev) =>
        prev.map((item) =>
          item.id === inv.id ? { ...item, status: "revoked" } : item
        )
      );
      setNotice(`Revoked staff invitation for ${inv.fullName}.`);
    } catch {
      setError("Network error while revoking invitation.");
    } finally {
      setRevokingId(null);
    }
  }

  const filteredAffiliations = React.useMemo(() => {
    if (affFilter === "all") return affiliations;
    return affiliations.filter((a) => a.status === affFilter);
  }, [affiliations, affFilter]);

  const filteredStaff = React.useMemo(() => {
    const q = staffQuery.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }, [staff, staffQuery]);

  const activeCount = affiliations.filter((a) => a.status === "active").length;
  const pendingCount = affiliations.filter((a) => a.status === "pending").length;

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

      {/* Invite Facility Healthcare Workers (Track B) */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <UserPlus className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Onboard Facility Staff &amp; Allied Healthcare Workers
          </CardTitle>
          <CardDescription>
            Invite nurses, midwives, lab technicians, pharmacy staff, medical
            records officers, or operations admins directly into your facility
            workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <form onSubmit={handleInviteStaff} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="staff-invite-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <Input
                  id="staff-invite-name"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="e.g. RN Blessing Okafor"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="staff-invite-email"
                  className="text-xs font-semibold text-slate-700"
                >
                  Work Email
                </label>
                <Input
                  id="staff-invite-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="blessing.okafor@hospital.ng"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Workspace Role
                </label>
                <SelectDropdown
                  value={inviteRole}
                  onChange={setInviteRole}
                  ariaLabel="Select staff role"
                  options={FACILITY_STAFF_ROLE_OPTIONS}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="staff-invite-title"
                  className="text-xs font-semibold text-slate-700"
                >
                  Job Title / Cadre
                </label>
                <Input
                  id="staff-invite-title"
                  required
                  value={inviteJobTitle}
                  onChange={(e) => setInviteJobTitle(e.target.value)}
                  placeholder="e.g. Ward Nurse, Lab Tech, Front Desk"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="staff-invite-dept"
                  className="text-xs font-semibold text-slate-700"
                >
                  Department
                </label>
                <Input
                  id="staff-invite-dept"
                  required
                  value={inviteDept}
                  onChange={(e) => setInviteDept(e.target.value)}
                  placeholder="e.g. Maternity, Diagnostics"
                />
              </div>
            </div>

            <Button type="submit" size="sm" disabled={inviting}>
              {inviting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {inviting ? "Sending invite..." : "Send Staff Invitation"}
            </Button>
          </form>

          {invitations.length > 0 && (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">
                        {inv.fullName}
                      </p>
                      <Badge variant="secondary">{inv.jobTitle}</Badge>
                      <Badge
                        variant={
                          inv.status === "accepted"
                            ? "default"
                            : inv.status === "pending"
                              ? "warning"
                              : "destructive"
                        }
                        className="capitalize"
                      >
                        {inv.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-slate-500">
                      {inv.email} · {inv.department} · Sent{" "}
                      {formatClinicalDate(inv.createdAt)}
                    </p>
                  </div>

                  {inv.status === "pending" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={revokingId === inv.id}
                      onClick={() => void handleRevokeInvite(inv)}
                    >
                      {revokingId === inv.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Affiliated Doctors Card */}
      <Card>
        <CardHeader className="flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Stethoscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Affiliated Clinicians ({affiliations.length})
            </CardTitle>
            <CardDescription>
              {activeCount} active · {pendingCount} pending mutual approval
            </CardDescription>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAFBF9] p-0.5">
            {(["all", "active", "pending"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAffFilter(tab)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer",
                  affFilter === tab
                    ? "bg-[#2E6B4E] text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="divide-y divide-slate-100 p-0">
          {filteredAffiliations.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              {affiliations.length === 0
                ? "No independent clinicians are affiliated with this facility yet."
                : `No ${affFilter} clinician affiliations.`}
            </div>
          ) : (
            filteredAffiliations.map((aff) => (
              <div
                key={aff.id}
                className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-950">
                    {aff.doctorName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {aff.specialty} · {aff.roleTitle}
                    {aff.departmentName ? ` · ${aff.departmentName}` : ""} ·{" "}
                    {formatClinicalDate(aff.createdAt)}
                  </p>
                </div>
                <Badge
                  variant={
                    aff.status === "active"
                      ? "default"
                      : aff.status === "pending"
                        ? "warning"
                        : "secondary"
                  }
                  className="w-fit capitalize"
                >
                  {aff.status}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Internal Care Team & Staff Roster */}
      <Card>
        <CardHeader className="flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Active Care Team &amp; Staff ({filteredStaff.length})
            </CardTitle>
            <CardDescription>
              Active hospital administrators, clinicians, and operational staff
            </CardDescription>
          </div>

          {staff.length > 0 && (
            <div className="relative sm:w-60">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={staffQuery}
                onChange={(e) => setStaffQuery(e.target.value)}
                placeholder="Search staff or department..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
              />
            </div>
          )}
        </CardHeader>

        <CardContent className="divide-y divide-slate-100 p-0">
          {filteredStaff.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              No staff members match your search.
            </div>
          ) : (
            filteredStaff.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs sm:px-6"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-950">
                    {member.fullName}
                  </p>
                  <p className="capitalize text-slate-500">
                    {member.role} · {member.department}
                  </p>
                </div>
                <Badge
                  variant={member.status === "active" ? "default" : "warning"}
                  className="capitalize"
                >
                  {member.status.replace("_", " ")}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
