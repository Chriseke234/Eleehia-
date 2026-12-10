"use client";

import * as React from "react";
import { Calendar, Plus, ShieldCheck, Users } from "lucide-react";
import type { FamilyMemberProfile } from "@/types/domain";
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

export function FamilyManager({
  initialMembers,
}: {
  initialMembers: FamilyMemberProfile[];
}) {
  const [members, setMembers] = React.useState(initialMembers);
  const [showForm, setShowForm] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [relationship, setRelationship] = React.useState("Child (Dependant)");
  const [ageLabel, setAgeLabel] = React.useState("");
  const [bloodGroup, setBloodGroup] = React.useState("O+");
  const [genotype, setGenotype] = React.useState("AA");
  const [saving, setSaving] = React.useState(false);

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/patient/family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          relationship,
          ageLabel,
          bloodGroup,
          genotype,
          canViewRecords: true,
          canManageAppointments: true,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as FamilyMemberProfile;
        setMembers((prev) => [created, ...prev]);
        setFullName("");
        setAgeLabel("");
        setShowForm(false);
      }
    } finally {
      setSaving(false);
    }
  }

  function togglePermission(
    id: string,
    field: "canViewRecords" | "canManageAppointments"
  ) {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: !m[field] } : m))
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          Add Family Member / Dependant
        </Button>
      </div>

      {showForm && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <CardTitle>Link Family or Dependant Profile</CardTitle>
            <CardDescription>
              Caregiver relationships are revocable and audit-logged.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddMember} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                />
                <Input
                  required
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Relationship (e.g. Daughter, Mother)"
                />
                <Input
                  required
                  value={ageLabel}
                  onChange={(e) => setAgeLabel(e.target.value)}
                  placeholder="Age (e.g. 4 years)"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <SelectDropdown
                  ariaLabel="Blood Group"
                  value={bloodGroup}
                  onChange={setBloodGroup}
                  options={[
                    "O+",
                    "O-",
                    "A+",
                    "A-",
                    "B+",
                    "B-",
                    "AB+",
                    "AB-",
                    "unknown",
                  ].map((bg) => ({
                    value: bg,
                    label: `Blood Group: ${bg}`,
                  }))}
                />
                <SelectDropdown
                  ariaLabel="Genotype"
                  value={genotype}
                  onChange={setGenotype}
                  options={["AA", "AS", "SS", "AC", "SC", "CC", "unknown"].map(
                    (g) => ({
                      value: g,
                      label: `Genotype: ${g}`,
                    })
                  )}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Linking..." : "Save Family Profile"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {members.map((member) => (
          <Card key={member.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>{member.fullName}</CardTitle>
                    <p className="text-xs text-slate-500">
                      {member.relationship} · {member.ageLabel}
                    </p>
                  </div>
                </div>
                <Badge variant="default">{member.eleehiaHealthId}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-600">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[11px] text-slate-400">Blood Group</p>
                  <p className="font-semibold text-slate-900">
                    {member.bloodGroup}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[11px] text-slate-400">Genotype</p>
                  <p className="font-semibold text-slate-900">
                    {member.genotype}
                  </p>
                </div>
              </div>

              {member.upcomingAppointment && (
                <p className="flex items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>{member.upcomingAppointment}</span>
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={member.canViewRecords ? "subtle" : "outline"}
                  onClick={() => togglePermission(member.id, "canViewRecords")}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {member.canViewRecords ? "Records: Allowed" : "Records: Off"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={member.canManageAppointments ? "subtle" : "outline"}
                  onClick={() =>
                    togglePermission(member.id, "canManageAppointments")
                  }
                >
                  {member.canManageAppointments
                    ? "Appointments: Allowed"
                    : "Appointments: Off"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
