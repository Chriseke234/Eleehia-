"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig } from "motion/react";
import { Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

interface AuthEditorialScene {
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  subline: string;
  imageUrl: string;
  imageAlt: string;
}

function getEditorialScene(pathname: string): AuthEditorialScene {
  if (pathname.startsWith("/doctor")) {
    return {
      eyebrow: "Clinician Network",
      headlineTop: "Modern Care",
      headlineBottom: "With Clear Context.",
      subline:
        "Chart structured visits, issue audited prescriptions, and connect with verified hospitals across Nigeria.",
      imageUrl:
        "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Healthcare professional reviewing clinical records",
    };
  }
  if (pathname.startsWith("/hospital")) {
    return {
      eyebrow: "Facility Operations",
      headlineTop: "Built For",
      headlineBottom: "Modern Clinics.",
      subline:
        "Unite departments, affiliated clinicians, laboratories, and pharmacies inside one isolated workspace.",
      imageUrl:
        "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Modern healthcare facility exterior",
    };
  }
  if (pathname.startsWith("/admin")) {
    return {
      eyebrow: "Platform Governance",
      headlineTop: "Verified Trust",
      headlineBottom: "At Every Step.",
      subline:
        "Protect clinical quality through credential verification, immutable audit trails, and strict privacy boundaries.",
      imageUrl:
        "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Clinical diagnostics laboratory oversight",
    };
  }
  if (pathname.startsWith("/invite")) {
    return {
      eyebrow: "Team Invitation",
      headlineTop: "Join Your",
      headlineBottom: "Care Team.",
      subline:
        "Activate your verified facility or operations workspace with role-scoped permissions in seconds.",
      imageUrl:
        "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Bright modern hospital corridor",
    };
  }
  return {
    eyebrow: "Personal Health",
    headlineTop: "Your Health,",
    headlineBottom: "Always In Your Hands.",
    subline:
      "Keep your medical records, lab explanations, prescriptions, and verified care providers in one calm, private space.",
    imageUrl:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Doctor consulting calmly with a patient",
  };
}

/**
 * Floating Split-Screen Authentication & Onboarding Shell.
 * Inspired by editorial split-pane auth cards, crafted in Eleehia's botanical
 * palette with Emil Kowalski ease-out motion and reduced-motion accessibility.
 */
export function AuthSplitShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/login";
  const scene = getEditorialScene(pathname);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-dvh items-center justify-center bg-[#F3F5F2] px-3 py-6 sm:px-6 sm:py-10">
        {/* Subtle botanical ambient backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(46,107,78,0.09),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(29,78,56,0.07),transparent_55%)]"
        />

        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: EASE_OUT_STRONG }}
          className="relative z-10 flex w-full max-w-[1060px] flex-col overflow-hidden rounded-[28px] bg-white p-2.5 shadow-[0_24px_70px_-24px_rgba(15,23,42,0.16)] ring-1 ring-slate-200/80 sm:p-3 lg:min-h-[660px] lg:flex-row"
        >
          {/* Left Editorial Visual Panel (Desktop) */}
          <aside className="relative hidden overflow-hidden rounded-[22px] bg-[#0D2319] lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
            {/* Real Editorial Healthcare Unsplash Photo */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={scene.imageUrl}
              alt={scene.imageAlt}
              className="absolute inset-0 h-full w-full object-cover opacity-55 mix-blend-luminosity"
            />
            {/* Deep Botanical Gradient Scrim for 7:1+ Text Contrast */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0C2117]/80 via-[#153B29]/55 to-[#091811]/95"
            />

            {/* Top Eyebrow + Hairline Rule */}
            <div className="relative z-10 flex items-center gap-3 px-8 pt-8">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C6DFD2]">
                {scene.eyebrow}
              </span>
              <span className="h-px flex-1 bg-white/25" aria-hidden="true" />
            </div>

            {/* Bottom Editorial Serif Headline & Trust Strip */}
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT_STRONG }}
              className="relative z-10 space-y-4 px-8 pb-8"
            >
              <h2 className="font-editorial text-[40px] font-normal leading-[1.08] tracking-tight text-white">
                {scene.headlineTop}
                <br />
                {scene.headlineBottom}
              </h2>
              <p className="max-w-xs text-xs leading-relaxed text-emerald-50/80">
                {scene.subline}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-emerald-50 backdrop-blur-sm">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#8DD3AF]" aria-hidden="true" />
                  NDPR Privacy Protected
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-emerald-50 backdrop-blur-sm">
                  <Lock className="h-3 w-3 text-[#8DD3AF]" aria-hidden="true" />
                  Patient-Controlled Access
                </span>
              </div>
            </motion.div>
          </aside>

          {/* Right Form Surface */}
          <div className="flex flex-1 flex-col justify-between px-4 py-6 sm:px-10 sm:py-9 lg:px-12">
            <div className="flex justify-center">
              <BrandLogo href="/" size="md" />
            </div>

            <motion.main
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_STRONG }}
              className="mx-auto my-6 w-full max-w-[400px]"
            >
              {children}
            </motion.main>

            <footer className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-[#2E6B4E]"
                aria-hidden="true"
              />
              <span>
                Your personal health information stays private and encrypted.
              </span>
            </footer>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
