import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  FileHeart,
  FlaskConical,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { ScrollReveal } from "@/components/motion/home-motion";

/**
 * Upgraded "Built For Every Part of Care" section:
 * - Asymmetric 12-column editorial bento grid (Patients & Hospitals featured wide).
 * - Warm sage, deep-forest, cream, and crisp white surfaces with real Unsplash photos.
 * - Ultra-crisp 1-sentence descriptions + 2 highlight chips per card.
 * - Smooth Emil Kowalski ease-out hover lift & image zoom.
 */
export function CareNetworkSection() {
  return (
    <section
      id="care-network"
      className="bg-[#FAFBF9] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Balanced Editorial Section Header */}
        <ScrollReveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
              Built For Every Part of Care
            </p>
            <h2 className="font-editorial text-balance text-3xl font-normal text-slate-950 sm:text-4xl sm:leading-[1.12]">
              One calm home for patients and the care teams who serve them
            </h2>
          </div>
          <p className="max-w-sm text-pretty text-sm leading-relaxed text-slate-600">
            Every patient, clinician, hospital, lab, and pharmacy works in a
            dedicated workspace — connected strictly through patient consent.
          </p>
        </ScrollReveal>

        {/* Asymmetric Bento Grid */}
        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* 01 · Patients & Families (Wide Featured Deep-Forest Card) */}
          <ScrollReveal delay={0} className="lg:col-span-7">
            <Link
              href="/patient"
              className="group grid h-full overflow-hidden rounded-2xl bg-[#0B2B1E] text-white shadow-sm ring-1 ring-slate-900/10 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:shadow-lg sm:grid-cols-12"
            >
              <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs font-medium text-emerald-300/80">
                      01
                    </span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-emerald-200">
                      <FileHeart className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-editorial text-2xl font-normal tracking-tight text-white">
                      Patients &amp; Families
                    </h3>
                    <p className="text-pretty text-sm leading-relaxed text-emerald-100/85">
                      Keep your medical records, offline emergency card, daily
                      medications, and family care neatly in your hands.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-emerald-100">
                      Personal records
                    </span>
                    <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-emerald-100">
                      Family &amp; maternal care
                    </span>
                  </div>
                </div>

                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  Open My Health
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="relative min-h-[210px] overflow-hidden bg-slate-900 sm:col-span-5">
                <Image
                  src="https://images.unsplash.com/photo-1609220136736-443140cffec6?auto=format&fit=crop&w=900&q=80"
                  alt="Warm family smiling together"
                  fill
                  className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 30vw"
                />
              </div>
            </Link>
          </ScrollReveal>

          {/* 02 · Clinicians & Allied Health (Elevated White Card with Photo Strip) */}
          <ScrollReveal delay={0.06} className="lg:col-span-5">
            <Link
              href="/doctor/onboarding"
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                <Image
                  src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=900&q=80"
                  alt="Clinician reviewing patient visit notes"
                  fill
                  className="object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs font-medium text-slate-400">
                      02
                    </span>
                    <Stethoscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-950 group-hover:text-[#2E6B4E] transition-colors">
                    Clinicians &amp; Specialists
                  </h3>
                  <p className="text-pretty text-sm leading-relaxed text-slate-600">
                    Built for verified doctors, nurses, midwives, dentists, and
                    allied practitioners — with role-scoped charting and
                    allergy-checked e-prescriptions.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      Structured SOAP notes
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      Audited e-prescriptions
                    </span>
                  </div>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6B4E]">
                  Open Clinician Portal
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          </ScrollReveal>

          {/* 03 · Hospitals & Clinics (Wide Featured Warm-Sage Card) */}
          <ScrollReveal delay={0.1} className="lg:col-span-7">
            <Link
              href="/hospital"
              className="group grid h-full overflow-hidden rounded-2xl border border-emerald-200/70 bg-[#EDF5F0] shadow-xs transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:shadow-md sm:grid-cols-12"
            >
              <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs font-medium text-[#2E6B4E]/80">
                      03
                    </span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#2E6B4E] shadow-xs">
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-editorial text-2xl font-normal tracking-tight text-slate-950">
                      Hospitals &amp; Clinics
                    </h3>
                    <p className="text-pretty text-sm leading-relaxed text-slate-700">
                      Run departments, bookings, and care teams smoothly — or
                      connect the clinic tools you already use.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="rounded-md bg-white/85 px-2.5 py-1 text-[11px] font-medium text-[#1D4E38]">
                      Departments &amp; bookings
                    </span>
                    <span className="rounded-md bg-white/85 px-2.5 py-1 text-[11px] font-medium text-[#1D4E38]">
                      Works with clinic tools
                    </span>
                  </div>
                </div>

                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4E38]">
                  Open Hospital Desk
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="relative min-h-[210px] overflow-hidden bg-emerald-100 sm:col-span-5">
                <Image
                  src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=900&q=80"
                  alt="Modern calm hospital building"
                  fill
                  className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 30vw"
                />
              </div>
            </Link>
          </ScrollReveal>

          {/* 04 · Laboratories (Elevated White Card with Lab Photo Strip) */}
          <ScrollReveal delay={0.14} className="lg:col-span-5">
            <Link
              href="/laboratory"
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:border-emerald-300/80 hover:shadow-md"
            >
              <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                <Image
                  src="https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80"
                  alt="Diagnostic laboratory scientist"
                  fill
                  className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs font-medium text-slate-400">
                      04
                    </span>
                    <FlaskConical className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-950 group-hover:text-[#2E6B4E] transition-colors">
                    Laboratories
                  </h3>
                  <p className="text-pretty text-sm leading-relaxed text-slate-600">
                    Track samples from collection to final sign-off and deliver
                    confirmed results straight to patients.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      Sample tracking
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      Digital results
                    </span>
                  </div>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6B4E]">
                  Open Laboratory
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          </ScrollReveal>

          {/* 05 · Pharmacies (Warm Cream Card) */}
          <ScrollReveal delay={0.18} className="lg:col-span-6">
            <Link
              href="/pharmacy"
              className="group grid h-full overflow-hidden rounded-2xl border border-amber-200/60 bg-[#F8F5EE] shadow-xs transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:shadow-md sm:grid-cols-12"
            >
              <div className="flex flex-col justify-between p-6 sm:col-span-7">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs font-medium text-slate-500">
                      05
                    </span>
                    <Pill className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-950 group-hover:text-[#2E6B4E] transition-colors">
                    Pharmacies
                  </h3>
                  <p className="text-pretty text-sm leading-relaxed text-slate-600">
                    Verify prescriptions fast, log what was dispensed, and keep
                    patients on track with refills.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      Prescription checks
                    </span>
                    <span className="rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      Refill reminders
                    </span>
                  </div>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6B4E]">
                  Open Pharmacy
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="relative min-h-[180px] overflow-hidden bg-amber-100/50 sm:col-span-5">
                <Image
                  src="https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80"
                  alt="Community pharmacy counter"
                  fill
                  className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 25vw"
                />
              </div>
            </Link>
          </ScrollReveal>

          {/* 06 · Trust & Verification (Crisp Editorial White Card) */}
          <ScrollReveal delay={0.22} className="lg:col-span-6">
            <Link
              href="/admin"
              className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:border-emerald-300/80 hover:shadow-md sm:p-7"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="tabular-nums text-xs font-medium text-slate-400">
                    06
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-slate-950 group-hover:text-[#2E6B4E] transition-colors">
                    Trust &amp; Verification
                  </h3>
                  <p className="text-pretty text-sm leading-relaxed text-slate-600">
                    Every doctor, hospital, laboratory, and pharmacy is checked
                    before joining Eleehia so you always know who you are
                    visiting.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <span className="rounded-md bg-[#EAF3EE] px-2.5 py-1 text-[11px] font-medium text-[#1D4E38]">
                    Verified doctors
                  </span>
                  <span className="rounded-md bg-[#EAF3EE] px-2.5 py-1 text-[11px] font-medium text-[#1D4E38]">
                    Confirmed facilities
                  </span>
                </div>
              </div>

              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6B4E]">
                Open Verification Desk
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
