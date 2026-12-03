import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileHeart,
  FlaskConical,
  Lock,
  Network,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const WORKSPACE_INDEX = [
  {
    number: "01",
    title: "Patient & Family",
    href: "/patient",
    icon: FileHeart,
    description:
      "Longitudinal personal health records with authorship provenance, Eleehia AI companion, medical document reader, family & maternal care, and revocable consents.",
  },
  {
    number: "02",
    title: "Healthcare Professionals",
    href: "/professional",
    icon: Stethoscope,
    description:
      "MDCN-verified clinician workspace for consented patient records, AI-assisted SOAP documentation, and audited e-prescriptions.",
  },
  {
    number: "03",
    title: "Hospitals & Clinics",
    href: "/hospital",
    icon: Building2,
    description:
      "Native hospital operations — departments, staff permissions, analytics — plus optional Eleehia Connect HL7 FHIR interoperability.",
  },
  {
    number: "04",
    title: "Diagnostic Laboratories",
    href: "/laboratory",
    icon: FlaskConical,
    description:
      "Test catalogues, specimen tracking, role-gated result sign-off, and verified digital delivery straight into patient health records.",
  },
  {
    number: "05",
    title: "Community Pharmacies",
    href: "/pharmacy",
    icon: Pill,
    description:
      "Scoped prescription verification, audited dispensing logs with pharmacist counseling notes, and medication catalogues.",
  },
  {
    number: "06",
    title: "Platform Governance",
    href: "/admin",
    icon: ShieldCheck,
    description:
      "Institutional and clinician credential verification, Eleehia AI safety monitoring, and metadata-only audit trails without clinical overreach.",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-[#F9FAF8]">
      {/* Editorial Hero */}
      <section className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <div className="space-y-7 lg:col-span-6">
            <p className="clinical-mono text-xs font-medium uppercase tracking-[0.14em] text-emerald-800">
              Unified Healthcare Ecosystem · Nigeria &amp; Global
            </p>

            <h1 className="font-editorial text-4xl font-medium tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Access and understand your health — in one trusted platform.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Eleehia connects patients, doctors, hospitals, laboratories, and
              pharmacies on a single privacy-first architecture. Own your
              longitudinal health records, interpret medical documents with
              Eleehia AI, and book verified care without friction.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/patient">
                <Button size="lg" className="w-full sm:w-auto">
                  Open Patient Workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/discover">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Find Verified Hospitals &amp; Doctors
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-6 border-t border-slate-200/80 pt-6">
              <div>
                <p className="clinical-mono text-2xl font-semibold text-slate-950">
                  06
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Role-based workspaces
                </p>
              </div>
              <div>
                <p className="clinical-mono text-2xl font-semibold text-slate-950">
                  100%
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  RLS &amp; consent-gated PHR
                </p>
              </div>
              <div>
                <p className="clinical-mono text-2xl font-semibold text-slate-950">
                  PWA
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Zero-PHI offline shell
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
              <div className="relative aspect-[4/3] w-full bg-slate-100">
                <Image
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1400&q=80"
                  alt="Healthcare clinician reviewing digital health records with a patient"
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <figcaption className="flex items-center justify-between gap-4 border-t border-slate-200/80 bg-white px-5 py-4">
                <div className="space-y-0.5">
                  <p className="clinical-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                    Provenance &amp; Consent By Design
                  </p>
                  <p className="text-sm text-slate-700">
                    Every diagnosis, lab result, and AI explanation tracks its
                    verified clinical source.
                  </p>
                </div>
                <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-700" />
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Hairline Index of All 6 Role-Based Workspaces */}
      <section
        id="workspaces"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <p className="clinical-mono text-xs font-medium uppercase tracking-[0.14em] text-emerald-800">
            One Unified Platform
          </p>
          <h2 className="font-editorial text-3xl font-medium tracking-tight text-slate-950 sm:text-4xl">
            Dedicated workspaces for every participant in care
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Architected as a modular monolith on PostgreSQL &amp; Supabase — one
            authoritative data layer with strict organisational boundaries and
            multi-role accounts.
          </p>
        </div>

        <div className="mt-12 grid border-t border-slate-200/90 sm:grid-cols-2 lg:grid-cols-3">
          {WORKSPACE_INDEX.map((ws) => {
            const Icon = ws.icon;
            return (
              <Link
                key={ws.href}
                href={ws.href}
                className="group flex flex-col justify-between border-b border-slate-200/90 bg-white/60 p-7 transition-colors hover:bg-white sm:odd:border-r lg:border-r lg:[&:nth-child(3n)]:border-r-0"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="clinical-mono text-xs font-medium text-slate-400">
                      {ws.number}
                    </span>
                    <Icon className="h-5 w-5 text-emerald-700" />
                  </div>
                  <h3 className="text-lg font-semibold tracking-[-0.01em] text-slate-950 group-hover:text-emerald-800 transition-colors">
                    {ws.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {ws.description}
                  </p>
                </div>

                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  Enter workspace
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Eleehia Own AI & Native + Connect Dual Model */}
      <section
        id="eleehia-ai"
        className="border-t border-slate-200/90 bg-white py-20"
      >
        <div className="mx-auto grid max-w-7xl divide-y divide-slate-200/90 border border-slate-200/90 rounded-2xl bg-[#F9FAF8] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="p-8 sm:p-10 space-y-6">
            <div className="inline-flex items-center gap-2 clinical-mono text-xs font-semibold uppercase tracking-wider text-teal-800">
              <Sparkles className="h-4 w-4" />
              Eleehia Own AI Engine (eleehia-med-v1)
            </div>
            <h2 className="font-editorial text-2xl font-medium text-slate-950 sm:text-3xl">
              Safety-first clinical guidance &amp; document intelligence
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Explains laboratory reports, prescriptions, and medical terms in
              plain language while enforcing deterministic clinical safety
              boundaries.
            </p>
            <ul className="space-y-3 text-sm text-slate-700">
              {[
                "Automatic emergency red-flag detection with Nigerian urgent-care escalation (112 / 767).",
                "Never impersonates a licensed doctor, never diagnoses definitively, never prescribes.",
                "AI-extracted summaries are always tagged separately from clinician-verified records.",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link href="/patient/ai-companion">
                <Button>
                  Try Eleehia AI Companion
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div id="security" className="p-8 sm:p-10 space-y-6 bg-white rounded-b-2xl lg:rounded-r-2xl lg:rounded-bl-none">
            <div className="inline-flex items-center gap-2 clinical-mono text-xs font-semibold uppercase tracking-wider text-emerald-800">
              <Network className="h-4 w-4" />
              Native Operations + Eleehia Connect
            </div>
            <h2 className="font-editorial text-2xl font-medium text-slate-950 sm:text-3xl">
              Privacy, consent &amp; optional interoperability by design
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Hospitals, laboratories, and pharmacies can run natively on
              Eleehia or connect existing HIS/LIS software via HL7 FHIR &amp;
              REST adapters.
            </p>
            <ul className="space-y-3 text-sm text-slate-700">
              {[
                "PostgreSQL Row-Level Security isolates every institution and gates records on explicit patient consent.",
                "Immutable audit logs record who accessed which clinical record, when, and in what context.",
                "Patients can grant or revoke clinician, caregiver, lab, and pharmacy access at any time.",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link href="/hospital">
                <Button variant="outline">
                  Explore Hospital Operations
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
