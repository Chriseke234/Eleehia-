import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Baby,
  Calendar,
  FileHeart,
  FileText,
  Pill,
  ShieldCheck,
  Stethoscope,
  Upload,
  Users,
} from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

export const dynamic = "force-dynamic";

export default async function PatientDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getPatientSnapshot(actor);
  const { patientProfile, appointments, medications, records, consents } =
    snapshot;

  const nextApt = appointments.find((a) => a.status !== "cancelled");
  const activeConsentsCount = consents.filter((c) => c.isActive).length;

  return (
    <div className="space-y-8">
      {/* Editorial Clinical Masthead — breathes directly on the warm paper canvas */}
      <header className="space-y-6 border-b border-slate-200/90 pb-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="clinical-mono font-semibold uppercase tracking-wider text-[#2E6B4E]">
                {patientProfile.eleehiaHealthId}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span>
                Blood{" "}
                <strong className="clinical-mono text-slate-900">
                  {patientProfile.bloodGroup}
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span>
                Genotype{" "}
                <strong className="clinical-mono text-slate-900">
                  {patientProfile.genotype}
                </strong>
              </span>
            </div>

            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              Good day, {patientProfile.fullName}
            </h1>
            <p className="max-w-xl text-pretty text-sm leading-relaxed text-slate-600">
              Your personal clinical dossier — upcoming visits, daily
              medications, lab results, and plain-English report explanations in
              one private place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/patient/documents"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2E6B4E] px-4 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-[#24553E]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Medical Report
            </Link>
            <Link
              href="/patient/appointments"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Book a Visit
            </Link>
          </div>
        </div>

        {/* Hairline Clinical Summary Ledger */}
        <dl className="grid grid-cols-2 gap-y-4 border-t border-slate-200/70 pt-5 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-slate-200/80">
          <div className="sm:pr-6">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              <FileHeart className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Records
            </dt>
            <dd className="tabular-nums mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">
              {records.length}
            </dd>
            <p className="mt-0.5 text-xs text-slate-500">
              Labs &amp; clinical notes
            </p>
          </div>

          <div className="sm:px-6">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Visits
            </dt>
            <dd className="tabular-nums mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">
              {appointments.length}
            </dd>
            <p className="tabular-nums mt-0.5 text-xs text-slate-500">
              {nextApt ? formatClinicalDate(nextApt.scheduledStart) : "None scheduled"}
            </p>
          </div>

          <div className="sm:px-6">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              <Pill className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Medications
            </dt>
            <dd className="tabular-nums mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">
              {medications.length}
            </dd>
            <p className="mt-0.5 text-xs text-slate-500">
              {medications.length > 0 ? "Active schedule" : "None active"}
            </p>
          </div>

          <div className="sm:pl-6">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Shared Access
            </dt>
            <dd className="tabular-nums mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">
              {activeConsentsCount}
            </dd>
            <p className="mt-0.5 text-xs text-slate-500">
              Revocable anytime
            </p>
          </div>
        </dl>
      </header>

      {/* Asymmetric 2-Column Clinical Dossier */}
      <div className="grid gap-7 lg:grid-cols-12">
        {/* Left Primary Column: Longitudinal Records + Active Medications */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader className="flex-row items-baseline justify-between space-y-0 border-b border-slate-100 pb-4">
              <div>
                <CardTitle>Recent Health Records</CardTitle>
                <CardDescription>
                  Verified hospital notes, lab results, and personal entries
                </CardDescription>
              </div>
              <Link
                href="/patient/records"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6B4E] hover:text-[#1D4E38]"
              >
                Full timeline
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {records.length === 0 ? (
                <div className="space-y-3 p-8 text-center">
                  <p className="text-sm text-slate-600">
                    No health records recorded yet.
                  </p>
                  <Link
                    href="/patient/records"
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Add your first record
                  </Link>
                </div>
              ) : (
                records.slice(0, 4).map((rec) => (
                  <article
                    key={rec.id}
                    className="space-y-1.5 px-5 py-4 transition-colors hover:bg-[#FAFBF9] sm:px-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-950">
                        {rec.title}
                      </p>
                      <ProvenanceBadge provenance={rec.provenance} />
                    </div>
                    <p className="text-pretty text-xs leading-relaxed text-slate-600">
                      {rec.summary}
                    </p>
                    <p className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-500">
                      <span>{rec.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="clinical-mono tabular-nums">
                        {formatClinicalDate(rec.recordedAt)}
                      </span>
                    </p>
                  </article>
                ))
              )}
            </CardContent>
          </Card>

          {/* Daily Medications Strip */}
          <Card>
            <CardHeader className="flex-row items-baseline justify-between space-y-0 border-b border-slate-100 pb-4">
              <div>
                <CardTitle>Active Medications</CardTitle>
                <CardDescription>
                  Current prescriptions and daily dosing instructions
                </CardDescription>
              </div>
              <Link
                href="/patient/medications"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6B4E] hover:text-[#1D4E38]"
              >
                All medications
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {medications.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">
                  No active medications on file. Prescriptions issued by your
                  verified clinicians will appear here automatically.
                </div>
              ) : (
                medications.slice(0, 3).map((med) => (
                  <div
                    key={med.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-slate-950">
                        {med.name}{" "}
                        <span className="clinical-mono text-xs font-normal text-slate-500">
                          {med.dosage}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">{med.frequency}</p>
                    </div>
                    <span className="text-xs font-medium text-[#2E6B4E]">
                      {med.route}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Companion Column: Upcoming Visits + Care Tools */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="flex-row items-baseline justify-between space-y-0 border-b border-slate-100 pb-4">
              <div>
                <CardTitle>Upcoming Visits</CardTitle>
                <CardDescription>Scheduled consultations</CardDescription>
              </div>
              <Link
                href="/patient/appointments"
                className="text-xs font-medium text-[#2E6B4E] hover:text-[#1D4E38]"
              >
                Manage
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {appointments.length === 0 ? (
                <div className="space-y-3 p-6 text-center">
                  <p className="text-sm text-slate-600">
                    No upcoming appointments scheduled.
                  </p>
                  <Link
                    href="/patient/appointments"
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Book a visit
                  </Link>
                </div>
              ) : (
                appointments.slice(0, 3).map((apt) => (
                  <div key={apt.id} className="space-y-1 px-5 py-4 sm:px-6">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-950">
                        {apt.doctorName}
                      </p>
                      <Badge variant="default" className="capitalize">
                        {apt.status}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-[#2E6B4E]">
                      {apt.specialty}
                    </p>
                    <p className="clinical-mono tabular-nums pt-1 text-[11px] text-slate-500">
                      {formatClinicalDate(apt.scheduledStart, true)} ·{" "}
                      {apt.location}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm">Care Tools</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              <Link
                href="/patient/ai-companion"
                className="flex items-center justify-between px-5 py-3.5 transition-colors duration-150 hover:bg-[#FAFBF9]"
              >
                <div className="flex items-center gap-3">
                  <Stethoscope
                    className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Health Guide
                    </p>
                    <p className="text-xs text-slate-500">
                      Ask about symptoms, labs, or upload a report
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                href="/patient/documents"
                className="flex items-center justify-between px-5 py-3.5 transition-colors duration-150 hover:bg-[#FAFBF9]"
              >
                <div className="flex items-center gap-3">
                  <FileText
                    className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Medical Report Reader
                    </p>
                    <p className="text-xs text-slate-500">
                      Upload PDFs or photos for plain-English explanations
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                href="/patient/family"
                className="flex items-center justify-between px-5 py-3.5 transition-colors duration-150 hover:bg-[#FAFBF9]"
              >
                <div className="flex items-center gap-3">
                  <Users
                    className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Family Care
                    </p>
                    <p className="text-xs text-slate-500">
                      {snapshot.familyMembers.length} linked family profiles
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                href="/patient/maternal"
                className="flex items-center justify-between px-5 py-3.5 transition-colors duration-150 hover:bg-[#FAFBF9]"
              >
                <div className="flex items-center gap-3">
                  <Baby
                    className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Maternal Care
                    </p>
                    <p className="text-xs text-slate-500">
                      {snapshot.maternalProfile
                        ? `Week ${snapshot.maternalProfile.gestationalWeeks}`
                        : "Track antenatal visits and home checks"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
