import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { listDoctorAffiliations } from "@/modules/professionals/affiliations";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function DoctorDashboardPage() {
  const actor = await requirePortalAccess("professional");
  const [snapshot, affiliations] = await Promise.all([
    getProfessionalSnapshot(actor),
    listDoctorAffiliations(actor),
  ]);

  let unsettledEarningsNgn = 0;
  let settledEarningsNgn = 0;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data: earnings } = await supabase
      .from("provider_earnings")
      .select("net_earning_amount, availability_status");
    for (const row of earnings ?? []) {
      const amount = Number(row.net_earning_amount ?? 0);
      if (row.availability_status === "settled") {
        settledEarningsNgn += amount;
      } else if (
        row.availability_status === "unsettled" ||
        row.availability_status === "available_for_settlement"
      ) {
        unsettledEarningsNgn += amount;
      }
    }
  }

  const pendingAffiliations = affiliations.filter(
    (a) => a.status === "pending"
  ).length;
  const topPatients = snapshot.authorisedPatients.slice(0, 4);
  const recentNotes = snapshot.recentConsultations.slice(0, 3);
  const recentRx = snapshot.recentPrescriptions.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Executive Clinician Masthead */}
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Doctor Desk
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              {snapshot.clinicianProfile.fullName}
            </h1>
            <p className="text-sm text-slate-600">
              {snapshot.clinicianProfile.specialty} ·{" "}
              {snapshot.clinicianProfile.institution}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                snapshot.clinicianProfile.verificationStatus === "verified"
                  ? "default"
                  : "warning"
              }
              className="clinical-mono px-3 py-1"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot.clinicianProfile.licenseNumber}
            </Badge>
            <Link
              href="/doctor/consultations"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2E6B4E] px-4 text-xs font-semibold text-white transition hover:bg-[#24553E]"
            >
              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
              New Visit Note
            </Link>
          </div>
        </div>

        {/* Practice Summary KPI Cards */}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
              Consented Patients
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
              {snapshot.authorisedPatients.length}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Signed Visit Notes
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {snapshot.recentConsultations.length}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Issued Prescriptions
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {snapshot.recentPrescriptions.length}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Settled Earnings
            </dt>
            <dd className="clinical-mono mt-1 text-xl font-semibold tabular-nums text-slate-950">
              {formatNgn(settledEarningsNgn)}
            </dd>
            {unsettledEarningsNgn > 0 && (
              <p className="mt-0.5 text-[11px] text-slate-500">
                {formatNgn(unsettledEarningsNgn)} pending
              </p>
            )}
          </div>
        </dl>
      </header>

      {/* Consented Patients Quick Launch + Recent Activity */}
      <DashboardSection delay={0.04}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Consented Patient Charts
              </CardTitle>
              <Link
                href="/doctor/consultations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
              >
                Open Charting
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {topPatients.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-slate-500">
                  No patients have shared their records with you yet.
                </div>
              ) : (
                topPatients.map((p) => (
                  <Link
                    key={p.patientId}
                    href={`/doctor/consultations?patient=${p.patientId}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#FAFBF9] sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-950">
                        {p.fullName}
                      </p>
                      <p className="clinical-mono truncate text-[11px] text-slate-500">
                        {p.eleehiaHealthId} · {p.consentScope}
                      </p>
                      {p.allergies.length > 0 && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-700">
                          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Allergies: {p.allergies.join(", ")}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Recent Signed Notes
              </CardTitle>
              <Link
                href="/doctor/consultations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {recentNotes.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-slate-500">
                  No signed consultation notes yet.
                </div>
              ) : (
                recentNotes.map((note) => (
                  <div
                    key={note.id}
                    className="space-y-1 px-5 py-3.5 text-xs sm:px-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold text-slate-900">
                        {note.patientName} — {note.chiefComplaint}
                      </p>
                      <span className="clinical-mono shrink-0 text-[11px] text-slate-400">
                        {formatClinicalDate(note.createdAt)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-slate-600">
                      {note.assessment}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardSection>

      {/* Quick Action Cards */}
      <DashboardSection delay={0.08}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/doctor/consultations"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Visit Notes &amp; SOAP
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Record structured vitals, draft SOAP summaries, and sign clinical
              notes.
            </p>
          </Link>

          <Link
            href="/doctor/prescriptions"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Pill className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              E-Prescriptions
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {recentRx.length > 0
                ? `${snapshot.recentPrescriptions.length} issued · Allergy-checked prescribing`
                : "Issue audited e-prescriptions with allergy safety checks."}
            </p>
          </Link>

          <Link
            href="/doctor/practice"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Practice, Affiliations &amp; Earnings
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {pendingAffiliations > 0
                ? `${pendingAffiliations} pending hospital invite · ${affiliations.length} total`
                : `${affiliations.length} affiliations · Manage independent practice`}
            </p>
          </Link>
        </div>
      </DashboardSection>
    </div>
  );
}
