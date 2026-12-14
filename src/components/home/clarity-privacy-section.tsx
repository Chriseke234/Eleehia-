"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE_OUT_STRONG, ScrollReveal } from "@/components/motion/home-motion";

const LAB_EXAMPLES = [
  {
    id: "bp",
    label: "Blood Pressure",
    reading: "124/78 mmHg",
    status: "In Range",
    plainEnglish:
      "Your resting blood pressure is steady and healthy. Keep logging morning readings before your next checkup.",
    doctorQuestion: "Should I keep the same daily routine until my next visit?",
  },
  {
    id: "glucose",
    label: "Blood Sugar",
    reading: "92 mg/dL",
    status: "Normal",
    plainEnglish:
      "Your fasting blood sugar is within the normal range (70–99 mg/dL), showing steady glucose control.",
    doctorQuestion: "When is the right time to repeat my 3-month sugar check?",
  },
  {
    id: "hb",
    label: "Haemoglobin",
    reading: "12.6 g/dL",
    status: "Healthy",
    plainEnglish:
      "Your red blood cell oxygen level looks healthy with no signs of anaemia in this result.",
    doctorQuestion: "Do I still need daily iron or folate supplements?",
  },
] as const;

const INITIAL_SHARING = [
  {
    id: "doctor",
    name: "Your Family Doctor",
    detail: "Visit notes & lab reports",
    enabled: true,
  },
  {
    id: "lab",
    name: "Diagnostic Laboratory",
    detail: "Send confirmed results only",
    enabled: true,
  },
  {
    id: "pharmacy",
    name: "Neighbourhood Pharmacy",
    detail: "Active prescriptions only",
    enabled: false,
  },
];

/**
 * Upgraded #how-it-works homepage section:
 * - Full-bleed warm healthcare Unsplash background with rich deep-forest scrim.
 * - Left: Editorial headline + interactive Plain-English Report Breakdown preview.
 * - Right: Frosted elevated Privacy card + interactive one-tap sharing toggles.
 * - Uses Emil Kowalski strong ease-out motion and ibelick/ui-skills baseline polish.
 */
export function ClarityPrivacySection() {
  const [activeLabId, setActiveLabId] = React.useState<string>(LAB_EXAMPLES[0].id);
  const [isPaused, setIsPaused] = React.useState(false);
  const [sharingList, setSharingList] = React.useState(INITIAL_SHARING);

  const activeLab =
    LAB_EXAMPLES.find((item) => item.id === activeLabId) ?? LAB_EXAMPLES[0];

  // Auto-cycle gently through lab examples; pause whenever the user hovers or interacts.
  React.useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveLabId((currentId) => {
        const idx = LAB_EXAMPLES.findIndex((item) => item.id === currentId);
        return LAB_EXAMPLES[(idx + 1) % LAB_EXAMPLES.length].id;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  function toggleSharing(id: string) {
    setSharingList((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, enabled: !row.enabled } : row
      )
    );
  }

  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden border-y border-slate-200/80 py-20 sm:py-24"
    >
      {/* Full-Bleed Warm Human Healthcare Background Photo (Real Unsplash URL) */}
      <Image
        src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1800&q=80"
        alt="Doctor and patient talking calmly in warm natural light"
        fill
        className="object-cover object-center"
        sizes="100vw"
      />
      {/* Rich Deep-Forest Scrim for High-Contrast Legibility */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#071D14]/92 via-[#0B2B1E]/86 to-[#0E3525]/82"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Column: Clarity When It Matters + Live Plain-English Preview */}
        <ScrollReveal delay={0} className="space-y-6 lg:col-span-6">
          <div className="space-y-3.5">
            <h2 className="font-editorial text-balance text-3xl font-normal text-white sm:text-4xl sm:leading-[1.12]">
              Understand every lab result and visit note — without guesswork
            </h2>
            <p className="max-w-lg text-pretty text-sm leading-relaxed text-emerald-50/85 sm:text-base">
              Upload or scan any medical report to get clear, plain-English
              context grounded in your profile, thoughtful questions for your
              clinician, and instant alerts when symptoms need urgent care.
            </p>
          </div>

          {/* Interactive Animated Plain-English Lab Breakdown Card */}
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={() => setIsPaused(false)}
            className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-5 text-white shadow-[0_18px_40px_-20px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-6"
          >
            <div className="relative flex flex-wrap items-center justify-between gap-2.5 border-b border-white/15 pb-3.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Tap a result to see how Eleehia explains it
              </span>
              <div
                role="tablist"
                aria-label="Sample lab results"
                className="flex flex-wrap gap-1.5"
              >
                {LAB_EXAMPLES.map((item) => {
                  const selected = item.id === activeLab.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveLabId(item.id);
                        setIsPaused(true);
                      }}
                      className={`relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 active:scale-[0.97] cursor-pointer ${
                        selected
                          ? "text-[#0B2B1E]"
                          : "bg-white/10 text-emerald-100 hover:bg-white/20"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="clarity-active-lab-pill"
                          transition={{
                            type: "spring",
                            stiffness: 460,
                            damping: 34,
                            mass: 0.8,
                          }}
                          className="absolute inset-0 rounded-lg bg-white shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Subtle auto-advance hairline indicator */}
              {!isPaused && (
                <motion.span
                  key={`progress-${activeLab.id}`}
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 4.5, ease: "linear" }}
                  style={{ transformOrigin: "left center" }}
                  className="pointer-events-none absolute -bottom-px left-0 right-0 h-[1.5px] bg-emerald-300/70"
                />
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeLab.id}
                initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
                transition={{ duration: 0.24, ease: EASE_OUT_STRONG }}
                className="mt-4 space-y-3.5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <p className="text-xs text-emerald-200/80">
                      {activeLab.label}
                    </p>
                    <p className="mt-0.5 tabular-nums text-2xl font-semibold tracking-tight text-white">
                      {activeLab.reading}
                    </p>
                  </div>
                  <motion.span
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: 0.22,
                      delay: 0.05,
                      ease: EASE_OUT_STRONG,
                    }}
                    className="rounded-md bg-emerald-400/20 px-2.5 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-300/30"
                  >
                    {activeLab.status}
                  </motion.span>
                </div>

                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: 0.06,
                    ease: EASE_OUT_STRONG,
                  }}
                  className="text-pretty text-xs leading-relaxed text-white/90 sm:text-sm"
                >
                  {activeLab.plainEnglish}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: 0.1,
                    ease: EASE_OUT_STRONG,
                  }}
                  className="rounded-xl border border-white/10 bg-[#071D14]/65 px-3.5 py-2.5 text-xs text-emerald-100/90"
                >
                  <span className="font-semibold text-emerald-300">
                    Question for your doctor:{" "}
                  </span>
                  &ldquo;{activeLab.doctorQuestion}&rdquo;
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          <ul className="space-y-2.5 text-sm text-emerald-50/90">
            {[
              "Flags urgent warning signs immediately and guides you to emergency care.",
              "Always keeps your doctor's confirmed notes separate from health guides.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-1">
            <Link href="/patient/ai-companion">
              <Button className="h-11 bg-white px-6 text-sm font-semibold text-[#0B2B1E] hover:bg-emerald-50">
                Try the Health Guide
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </ScrollReveal>

        {/* Right Column: Frosted Elevated Privacy Card + Interactive One-Tap Sharing */}
        <ScrollReveal
          delay={0.08}
          className="rounded-2xl border border-white/25 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-8 lg:col-span-6 space-y-6"
        >
          <div className="space-y-3">
            <h3 className="font-editorial text-balance text-2xl font-normal text-slate-950 sm:text-3xl">
              Your records stay yours — at every clinic you visit
            </h3>
            <p className="text-pretty text-sm leading-relaxed text-slate-600">
              No doctor, hospital, lab, or pharmacy can open your chart unless
              you grant scoped access. Turn permissions off in one tap and track
              every view in your immutable access log.
            </p>
          </div>

          {/* Interactive One-Tap Sharing Controls Preview */}
          <div className="rounded-xl border border-slate-200/90 bg-[#FAFBF9] divide-y divide-slate-200/80">
            <div className="flex items-center justify-between px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Who Can View Your Records</span>
              <span className="tabular-nums text-[#2E6B4E]">
                {sharingList.filter((s) => s.enabled).length} active
              </span>
            </div>
            {sharingList.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    {row.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{row.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSharing(row.id)}
                  aria-pressed={row.enabled}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${
                    row.enabled
                      ? "bg-[#EAF3EE] text-[#1D4E38] ring-1 ring-[#2E6B4E]/25"
                      : "bg-slate-200/80 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {row.enabled ? "Shared" : "Off"}
                </button>
              </div>
            ))}
          </div>

          <ul className="space-y-2.5 text-sm text-slate-700">
            {[
              "Share your history in one tap — and turn off access anytime.",
              "See a clear timeline of who viewed your records and when.",
              "Keep children's and elderly parents' profiles neatly under one roof.",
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
              <Button variant="outline" className="w-full sm:w-auto">
                Browse Verified Hospitals &amp; Doctors
              </Button>
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
