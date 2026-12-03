import Image from "next/image";
import Link from "next/link";
import { Activity, HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClarityPrivacySection } from "@/components/home/clarity-privacy-section";
import { CareNetworkSection } from "@/components/home/care-network-section";
import {
  AnimatedHealthScore,
  BentoCardMotion,
  HeroReveal,
  HomepageMotionProvider,
  RestingPulseRing,
} from "@/components/motion/home-motion";

export default function LandingPage() {
  return (
    <HomepageMotionProvider>
      <div className="bg-white">
        {/* Reference-Matched Centered Editorial Hero + Animated 3-Column Bento Visual */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:px-8">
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

        {/* Full-Bleed Background Clarity & Privacy Section */}
        <ClarityPrivacySection />

        {/* Asymmetric Editorial Bento Care Network Section */}
        <CareNetworkSection />
      </div>
    </HomepageMotionProvider>
  );
}
