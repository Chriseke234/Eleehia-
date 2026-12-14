"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Network,
  Phone,
  Search,
  Stethoscope,
} from "lucide-react";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";
import {
  PRACTITIONER_CATEGORIES,
  PRACTITIONER_SPECIALTIES,
  type PractitionerCategoryId,
} from "@/modules/professionals/cadres";
import { formatNgn } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectDropdown } from "@/components/ui/select-dropdown";

interface DiscoveryExplorerProps {
  initialInstitutions: DiscoveryHospital[];
  initialDoctors: DiscoveryDoctor[];
}

export function DiscoveryExplorer({
  initialInstitutions,
  initialDoctors,
}: DiscoveryExplorerProps) {
  const [query, setQuery] = React.useState("");
  const [stateFilter, setStateFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState<
    "all" | PractitionerCategoryId
  >("all");

  const allowedSpecialtiesForCategory = React.useMemo(() => {
    if (categoryFilter === "all") return null;
    return new Set(
      PRACTITIONER_SPECIALTIES.filter((s) => s.category === categoryFilter).map(
        (s) => s.value.toLowerCase()
      )
    );
  }, [categoryFilter]);

  const filteredInstitutions = initialInstitutions.filter((inst) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      inst.name.toLowerCase().includes(q) ||
      inst.city.toLowerCase().includes(q) ||
      inst.specialties.some((s) => s.toLowerCase().includes(q));
    const matchesState =
      stateFilter === "all" || inst.state.toLowerCase() === stateFilter;
    const matchesType =
      typeFilter === "all" || inst.orgType === typeFilter;
    return matchesQ && matchesState && matchesType;
  });

  const filteredDoctors = initialDoctors.filter((doc) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      doc.fullName.toLowerCase().includes(q) ||
      doc.specialty.toLowerCase().includes(q) ||
      doc.hospitalName.toLowerCase().includes(q);
    const matchesState =
      stateFilter === "all" || doc.state.toLowerCase() === stateFilter;
    const matchesCategory =
      !allowedSpecialtiesForCategory ||
      allowedSpecialtiesForCategory.has(doc.specialty.toLowerCase()) ||
      PRACTITIONER_SPECIALTIES.some(
        (s) =>
          s.category === categoryFilter &&
          doc.specialty.toLowerCase().includes(s.value.toLowerCase().split(" ")[0])
      );
    return matchesQ && matchesState && matchesCategory;
  });

  return (
    <div className="space-y-10">
      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hospitals, specialties, labs, or practitioners..."
                className="pl-9"
              />
            </div>

            <div className="md:col-span-3">
              <SelectDropdown
                ariaLabel="Filter by practitioner category"
                value={categoryFilter}
                onChange={(v) =>
                  setCategoryFilter(v as "all" | PractitionerCategoryId)
                }
                options={[
                  { value: "all", label: "All Care Categories" },
                  ...PRACTITIONER_CATEGORIES.map((c) => ({
                    value: c.id,
                    label: c.label,
                  })),
                ]}
              />
            </div>

            <div className="md:col-span-2">
              <SelectDropdown
                ariaLabel="Filter by state"
                value={stateFilter}
                onChange={setStateFilter}
                options={[
                  { value: "all", label: "All States" },
                  { value: "lagos", label: "Lagos" },
                  { value: "fct abuja", label: "FCT Abuja" },
                ]}
              />
            </div>

            <div className="md:col-span-3">
              <SelectDropdown
                ariaLabel="Filter by facility type"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "all", label: "All Facility Types" },
                  { value: "hospital", label: "Hospitals & Clinics" },
                  { value: "laboratory", label: "Diagnostic Laboratories" },
                  { value: "pharmacy", label: "Pharmacies" },
                ]}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verified Doctors */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Stethoscope className="h-5 w-5 text-emerald-600" />
            Verified Healthcare Professionals ({filteredDoctors.length})
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doc) => (
            <Card key={doc.id} className="overflow-hidden flex flex-col">
              <div className="relative h-48 w-full bg-slate-100">
                <Image
                  src={doc.imageUrl}
                  alt={doc.fullName}
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle>{doc.fullName}</CardTitle>
                    <p className="mt-0.5 text-xs font-medium text-emerald-700">
                      {doc.specialty}
                    </p>
                  </div>
                  <Badge variant="default">
                    <CheckCircle2 className="h-3 w-3" />
                    MDCN Verified
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between space-y-4 text-xs text-slate-600">
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2">
                    <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{doc.hospitalName}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{doc.city}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Next slot: {doc.nextAvailableSlot}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-[11px] text-slate-400">Consultation</p>
                    <p className="text-sm font-bold text-slate-900">
                      {formatNgn(doc.consultationFeeNgn)}
                    </p>
                  </div>
                  <Link href="/patient/appointments">
                    <Button size="sm">
                      <Calendar className="h-3.5 w-3.5" />
                      Book Visit
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Verified Institutions */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Building2 className="h-5 w-5 text-emerald-600" />
          Verified Hospitals, Laboratories &amp; Pharmacies (
          {filteredInstitutions.length})
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {filteredInstitutions.map((inst) => (
            <Card key={inst.id} className="overflow-hidden">
              <div className="relative h-48 w-full bg-slate-100">
                <Image
                  src={inst.imageUrl}
                  alt={inst.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute left-3 top-3 flex gap-2">
                  <Badge variant="default" className="capitalize bg-white/95">
                    {inst.orgType}
                  </Badge>
                  {inst.connectEnabled && (
                    <Badge variant="info" className="bg-white/95">
                      <Network className="h-3 w-3" />
                      Eleehia Connect
                    </Badge>
                  )}
                </div>
              </div>
              <CardHeader className="pb-2">
                <CardTitle>{inst.name}</CardTitle>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {inst.address}
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {inst.specialties.map((spec) => (
                    <Badge key={spec} variant="secondary">
                      {spec}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    {inst.phone}
                  </span>
                  <span className="font-medium text-emerald-700">
                    {inst.openHours}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
