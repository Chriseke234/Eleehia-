import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileHeart,
  FlaskConical,
  HeartPulse,
  Lock,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AnimatedHealthScore,
  BentoCardMotion,
  HeroReveal,
  HomepageMotionProvider,
  RestingPulseRing,
  ScrollReveal,
} from "@/components/motion/home-motion";

const CARE_SPACES = [
  {
    number: "01",
    title: "Patients & Families",
    href: "/patient",
    icon: FileHeart,
    description:
      "Keep lab reports, prescriptions, allergies, antenatal visits, and family care records together — easy to read and always in your hands.",
  },
  {
    number: "02",
    title: "Doctors",
    href: "/professional",
    icon: Stethoscope,
    description:
      "Review the patient history you have been invited to see, write clear visit notes, and send prescriptions without paperwork delays.",
  },
  {
    number: "03",
    title: "Hospitals & Clinics",
    href: "/hospital",
    icon: Building2,
    description:
      "Manage departments, daily bookings, and staff schedules directly in Eleehia, or link the clinic software you already use.",
  },
  {
    number: "04",
    title: "Laboratories",
    href: "/laboratory",
    icon: FlaskConical,
    description:
      "Track test orders from sample collection to final sign-off and send finished results straight to the patient and doctor.",
  },
  {
    number: "05",
    title: "Pharmacies",
    href: "/pharmacy",
    icon: Pill,
    description:
      "Confirm prescriptions quickly, record what was dispensed, and help patients stay on track with refills.",
  },
  {
    number: "06",
    title: "Trust & Verification",
    href: "/admin",
    icon: ShieldCheck,
    description:
      "Every doctor, hospital, laboratory, and pharmacy is checked before joining Eleehia so patients know who they are visiting.",
  },
];

export default function LandingPage() {
  return (
    <HomepageMotionProvider>
      <div className="bg-white">
        {/* Reference-Matched Centered Editorial Hero + Animated 3-Column Bento Visual */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:px-8">
          {/* Staggered Centered Header */}
          <div className="mx-auto max-w-2xl text-center space-y-5">
            <HeroReveal delay={0}>
              <p className="text-xs font-medium tracking-wide text-slate-600">
                Personal &amp; Family Healthcare
              </p>
            </HeroReveal>

            <HeroReveal delay={0.06}>
              <h1 className="font-editorial text-balance text-4xl font-normal tracking-tight text-slate-950 sm:text-6xl sm:leading-[1.06]">
                Access and Understand
                <br />
                Your Health
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.12}>
              <p className="mx-auto max-w-lg text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
                Keep your medical records, lab results, prescriptions, and
                doctor visits in one calm, private place — built for you and the
                people you care for.
              </p>
            </HeroReveal>

            <HeroReveal delay={0.18} className="pt-2">
              <Link href="/patient">
                <Button
                  size="lg"
                  className="h-11 rounded-lg bg-[#2E6B4E] px-7 text-sm font-medium text-white hover:bg-[#24553E]"
                >
                  Open My Health Profile
                </Button>
              </Link>
            </HeroReveal>
          </div>

          {/* 3-Column Animated Bento Showcase */}
          <div className="mt-12 grid gap-4 md:grid-cols-12 md:items-stretch">
            {/* Left Wide Monochrome Portrait Card (6 cols) */}
            <BentoCardMotion
              delay={0.22}
              className="relative min-h-[340px] overflow-hidden rounded-2xl bg-slate-900 sm:min-h-[410px] md:col-span-6"
            >
              <Image
                src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1200&q=80"
                alt="Healthy woman smiling in calm portrait"
                fill
                priority
                className="object-cover object-top grayscale contrast-110 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.02]"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-slate-900/35" />

              <div
                className="pointer-events-none absolute right-0 top-0 h-14 w-14 bg-[#FF8A5B]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-0 right-0 h-20 w-20 bg-[#D9B8FF]"
                style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
                aria-hidden="true"
              />

              <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white">
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-medium text-white/80">
                      Blood Pressure
                    </p>
                    <p className="tabular-nums text-3xl font-medium tracking-tight">
                      124/78{" "}
                      <span className="text-xs font-normal text-white/75">
                        mmHg
                      </span>
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium text-white/80">
                      Haemoglobin
                    </p>
                    <p className="tabular-nums text-3xl font-medium tracking-tight">
                      12.6{" "}
                      <span className="text-xs font-normal text-white/75">
                        g/dL
                      </span>
                    </p>
                  </div>
                </div>

                <p className="max-w-xs text-xs leading-relaxed text-white/90 text-pretty">
                  Your latest lab report and resting blood pressure are within a
                  healthy range for your upcoming checkup.
                </p>
              </div>
            </BentoCardMotion>

            {/* Middle Stacked Column (3 cols) */}
            <div className="grid grid-cols-2 gap-4 md:col-span-3 md:grid-cols-1 md:grid-rows-2">
              <BentoCardMotion
                delay={0.28}
                className="relative min-h-[195px] overflow-hidden rounded-t-[96px] rounded-b-2xl bg-slate-100"
              >
                <Image
                  src="https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80"
                  alt="Smiling patient portrait"
                  fill
                  className="object-cover object-top grayscale transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03]"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
              </BentoCardMotion>

              <BentoCardMotion
                delay={0.34}
                className="flex min-h-[195px] flex-col justify-between rounded-2xl bg-[#E9D5FF] p-4 text-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="tabular-nums text-xl font-semibold tracking-tight">
                    72{" "}
                    <span className="text-xs font-normal text-slate-700">
                      bpm
                    </span>
                  </p>
                  <span className="rounded-md bg-[#FBBF77] px-2 py-0.5 text-[10px] font-semibold text-slate-950">
                    In Range
                  </span>
                </div>

                <RestingPulseRing>
                  <HeartPulse
                    className="h-8 w-8 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                </RestingPulseRing>

                <div className="flex items-center justify-between text-[11px] text-slate-700">
                  <span>Resting pulse</span>
                  <span className="tabular-nums">2 min ago</span>
                </div>
              </BentoCardMotion>
            </div>

            {/* Right Tall Deep-Forest Health Score Card (3 cols) */}
            <BentoCardMotion
              delay={0.38}
              className="flex min-h-[340px] flex-col justify-between rounded-2xl bg-[#0B2B1E] p-5 text-white sm:min-h-[410px] md:col-span-3"
            >
              <div className="mx-auto mt-1 relative h-32 w-32 overflow-hidden rounded-full ring-2 ring-white/15">
                <Image
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80"
                  alt="Calm adult portrait"
                  fill
                  className="object-cover object-top grayscale transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.04]"
                  sizes="(max-width: 768px) 100vw, 25vw"
                />
              </div>

              <div className="space-y-1.5 pt-8">
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-200/90">
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  Care Readiness
                </p>
                <AnimatedHealthScore target={96} />
                <p className="text-xs leading-relaxed text-emerald-100/80">
                  Checkups, lab reports, and daily medications are up to date.
                </p>
              </div>
            </BentoCardMotion>
          </div>
        </section>

        {/* How It Works — Scroll-Revealed Two-Column Section */}
        <section
          id="how-it-works"
          className="border-y border-slate-200/80 bg-[#FAFBF9] py-20"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <ScrollReveal delay={0} className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2E6B4E]">
                Clarity When It Matters
              </p>
              <h2 className="font-editorial text-balance text-3xl font-normal text-slate-950 sm:text-4xl">
                Understand every lab report and visit note in plain language
              </h2>
              <p className="text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
                Medical paperwork should not feel confusing. Eleehia explains
                everyday lab numbers, prescriptions, and symptoms clearly so you
                walk into every appointment prepared.
              </p>
              <ul className="space-y-3 pt-2 text-sm text-slate-700">
                {[
                  "Highlights urgent warning signs immediately and directs you to emergency care.",
                  "Always keeps your doctor's confirmed notes separate from educational guides.",
                  "Helps you write down the right questions before your consultation.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link href="/patient/ai-companion">
                  <Button className="bg-[#2E6B4E] hover:bg-[#24553E]">
                    Try the Health Guide
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal
              delay={0.08}
              className="rounded-2xl border border-slate-200/90 bg-white p-8 space-y-5"
            >
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2E6B4E]">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Private By Default
              </div>
              <h3 className="font-editorial text-balance text-2xl font-normal text-slate-950">
                Your records stay yours — wherever you receive care
              </h3>
              <p className="text-pretty text-sm leading-relaxed text-slate-600">
                Whether you visit a specialist hospital in Lagos, a clinic in
                Abuja, or a neighbourhood pharmacy, nobody sees your medical
                history unless you say yes.
              </p>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  "Share your history with a doctor or caregiver in one tap — and remove access anytime.",
                  "See a clear timeline of who viewed your records and when.",
                  "Store children's and elderly parents' health profiles neatly under one roof.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <Link href="/discover">
                  <Button variant="outline">
                    Browse Verified Hospitals &amp; Doctors
                  </Button>
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Care Network Index — Staggered Scroll Reveal */}
        <section
          id="care-network"
          className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <ScrollReveal className="max-w-xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E6B4E]">
              Built For Every Part of Care
            </p>
            <h2 className="font-editorial text-balance text-3xl font-normal text-slate-950 sm:text-4xl">
              One home for patients and the care teams who serve them
            </h2>
          </ScrollReveal>

          <div className="mt-10 grid border-t border-slate-200/90 sm:grid-cols-2 lg:grid-cols-3">
            {CARE_SPACES.map((space, idx) => {
              const Icon = space.icon;
              return (
                <ScrollReveal
                  key={space.href}
                  delay={idx * 0.05}
                  className="border-b border-slate-200/90 sm:odd:border-r lg:border-r lg:[&:nth-child(3n)]:border-r-0"
                >
                  <Link
                    href={space.href}
                    className="group flex h-full flex-col justify-between p-7 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#FAFBF9]"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="tabular-nums text-xs font-medium text-slate-400">
                          {space.number}
                        </span>
                        <Icon
                          className="h-5 w-5 text-[#2E6B4E] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="text-base font-semibold text-slate-950 transition-colors duration-150 group-hover:text-[#2E6B4E]">
                        {space.title}
                      </h3>
                      <p className="text-pretty text-sm leading-relaxed text-slate-600">
                        {space.description}
                      </p>
                    </div>

                    <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6B4E]">
                      Open
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
      </div>
    </HomepageMotionProvider>
  );
}
