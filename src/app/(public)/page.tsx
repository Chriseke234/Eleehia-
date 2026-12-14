import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  HeartPulse,
  Search,
  ShieldCheck,
} from "lucide-react";
import { ClarityPrivacySection } from "@/components/home/clarity-privacy-section";
import { CareNetworkSection } from "@/components/home/care-network-section";
import {
  AnimatedHealthScore,
  BentoCardMotion,
  HeroReveal,
  HomepageMotionProvider,
  RestingPulseRing,
} from "@/components/motion/home-motion";

const REGULATORY_BADGES = [
  { code: "MDCN", label: "Doctors & Dentists" },
  { code: "NMCN", label: "Nurses & Midwives" },
  { code: "PCN", label: "Pharmacies" },
  { code: "MLSCN", label: "Laboratories" },
  { code: "HEFAMAA", label: "Hospitals & Clinics" },
  { code: "NDPR", label: "Privacy Protected" },
] as const;

export default function LandingPage() {
  return (
    <HomepageMotionProvider>
      <div className="bg-white">
        {/* Editorial Hero + Unified Botanical & Warm Ivory 3-Column Bento */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-5 text-center">
            <HeroReveal delay={0}>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#1D4E38]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                Personal, Family &amp; Clinical Care
              </p>
            </HeroReveal>

            <HeroReveal delay={0.06}>
              <h1 className="font-editorial text-balance text-4xl font-normal tracking-tight text-slate-950 sm:text-6xl sm:leading-[1.06]">
                Understand Your Health.
                <br />
                Own Every Record.
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.12}>
              <p className="mx-auto max-w-xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
                Keep your lab reports, prescriptions, emergency details, and
                clinic visits in one calm, private home — backed by plain-language
                health guidance and verified healthcare providers across Nigeria.
              </p>
            </HeroReveal>

            <HeroReveal
              delay={0.18}
              className="flex flex-wrap items-center justify-center gap-3 pt-2"
            >
              <Link
                href="/patient"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-6 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#1D4E38] active:scale-[0.985]"
              >
                Open My Health Profile
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/discover"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-800 transition-all duration-150 hover:border-[#C6DFD2] hover:bg-[#FAFBF9] active:scale-[0.985]"
              >
                <Search className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Find Verified Care
              </Link>
            </HeroReveal>
          </div>

          {/* 3-Column Unified Botanical & Warm Ivory Bento Showcase */}
          <div className="mt-12 grid gap-4 md:grid-cols-12 md:items-stretch">
            {/* Left Wide Editorial Portrait Card */}
            <BentoCardMotion
              delay={0.22}
              className="relative min-h-[340px] overflow-hidden rounded-2xl bg-[#0D2319] sm:min-h-[410px] md:col-span-6"
            >
              <Image
                src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1200&q=80"
                alt="Healthy woman smiling in calm portrait"
                fill
                priority
                className="object-cover object-top grayscale contrast-110 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.02]"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091A12]/90 via-[#0F2A1D]/30 to-[#091A12]/45" />

              <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-4">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-emerald-200/85">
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
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-emerald-200/85">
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

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-emerald-100 backdrop-blur-md">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    Verified Lab Summary
                  </span>
                </div>

                <p className="max-w-xs text-pretty text-xs leading-relaxed text-emerald-50/90">
                  Your recent lab markers and resting blood pressure are within
                  a healthy range ahead of your next clinic review.
                </p>
              </div>
            </BentoCardMotion>

            {/* Middle Stacked Portrait + Botanical Sage Vitals Card */}
            <div className="grid grid-cols-2 gap-4 md:col-span-3 md:grid-cols-1 md:grid-rows-2">
              <BentoCardMotion
                delay={0.28}
                className="relative min-h-[195px] overflow-hidden rounded-t-[96px] rounded-b-2xl bg-slate-100 ring-1 ring-slate-200/70"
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
                className="flex min-h-[195px] flex-col justify-between rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE] p-4 text-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="tabular-nums text-xl font-semibold tracking-tight text-[#0D2319]">
                    72{" "}
                    <span className="text-xs font-normal text-[#1D4E38]/80">
                      bpm
                    </span>
                  </p>
                  <span className="rounded-full bg-[#2E6B4E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    In Range
                  </span>
                </div>

                <RestingPulseRing>
                  <HeartPulse
                    className="h-8 w-8 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                </RestingPulseRing>

                <div className="flex items-center justify-between text-[11px] font-medium text-[#1D4E38]">
                  <span>Resting pulse</span>
                  <span className="tabular-nums text-[#1D4E38]/75">
                    Updated today
                  </span>
                </div>
              </BentoCardMotion>
            </div>

            {/* Right Deep-Forest Care Readiness Card */}
            <BentoCardMotion
              delay={0.38}
              className="flex min-h-[340px] flex-col justify-between rounded-2xl bg-[#0B2B1E] p-5 text-white sm:min-h-[410px] md:col-span-3"
            >
              <div className="relative mx-auto mt-1 h-32 w-32 overflow-hidden rounded-full ring-2 ring-emerald-200/20">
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
                  Checkups, emergency card, lab results, and daily medications
                  stay organised and ready whenever you need care.
                </p>
              </div>
            </BentoCardMotion>
          </div>

          {/* Regulatory & Privacy Verification Trust Strip */}
          <HeroReveal delay={0.42}>
            <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-[#FAFBF9] px-5 py-4 lg:flex-row">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                Verified Healthcare Standards
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {REGULATORY_BADGES.map((item) => (
                  <span
                    key={item.code}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600"
                  >
                    <strong className="font-semibold text-[#1D4E38]">
                      {item.code}
                    </strong>
                    <span className="hidden sm:inline text-slate-400">·</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </HeroReveal>
        </section>

        {/* Full-Bleed Background Clarity & Privacy Section */}
        <ClarityPrivacySection />

        {/* Asymmetric Editorial Bento Care Network Section */}
        <CareNetworkSection />
      </div>
    </HomepageMotionProvider>
  );
}
