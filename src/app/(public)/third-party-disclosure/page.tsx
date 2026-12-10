import type { Metadata } from "next";
import Link from "next/link";
import {
  Cloud,
  Database,
  FileLock2,
  Globe,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CookiePreferencesTrigger } from "@/components/shared/cookie-preferences-trigger";

export const metadata: Metadata = {
  title: "Third-Party Disclosure",
  description:
    "Transparent disclosure of third-party infrastructure, AI processing partners, and content services used by Eleehia Health.",
};

const THIRD_PARTY_PROCESSORS = [
  {
    name: "Supabase (Database, Authentication & Private Storage)",
    category: "Core Infrastructure Sub-Processor",
    icon: Database,
    dataHandled:
      "Account authentication credentials, encrypted PostgreSQL health records protected by Row-Level Security (RLS), and private medical documents stored in isolated per-user storage buckets.",
    purpose:
      "Primary backend database, secure session authentication, realtime care updates, and short-lived signed URL generation for medical files.",
    safeguards:
      "Row-Level Security enforces strict patient ownership and explicit consent scopes. Private storage objects are never publicly accessible.",
  },
  {
    name: "Server-Side AI Language & Vision Providers (Google Gemini, OpenAI, Anthropic)",
    category: "Optional Hybrid AI Processing",
    icon: Sparkles,
    dataHandled:
      "Only the question text, optional user-selected document/image upload, and minimised clinical context explicitly submitted by you when requesting an AI Health Guide or Medical Report Reader explanation.",
    purpose:
      "Reads uploaded medical images or PDFs and translates clinical terms into plain-English explanations and suggested questions for your doctor.",
    safeguards:
      "Invoked strictly server-side (API keys are never exposed to the browser), preceded by deterministic safety and prompt-injection checks, with automatic fallback to Eleehia's built-in clinical engine. Emergency red-flag queries stay on Eleehia's native deterministic engine.",
  },
  {
    name: "Google Fonts (Typography Delivery)",
    category: "Static Asset & Performance",
    icon: Globe,
    dataHandled:
      "Standard font asset requests handled through Next.js font optimisation (no health records or account identifiers).",
    purpose:
      "Renders accessible editorial and clinical monospace typography (Newsreader, Plus Jakarta Sans, JetBrains Mono).",
    safeguards:
      "Served without tracking cookies or access to patient portal data.",
  },
  {
    name: "Unsplash (Editorial Photography)",
    category: "Public Media CDN",
    icon: Cloud,
    dataHandled:
      "Standard HTTP image requests for public marketing and editorial illustrations on public pages only.",
    purpose:
      "Displays verified healthcare photography on public landing and discovery views.",
    safeguards:
      "Never loaded with patient identifiers or medical document content; strictly allowlisted via Content Security Policy.",
  },
] as const;

export default function ThirdPartyDisclosurePage() {
  return (
    <main className="bg-[#FAFBF9] py-12 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <header className="space-y-3 border-b border-slate-200/80 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
            Transparency &amp; Sub-Processors
          </p>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
            Third-Party Disclosure
          </h1>
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
            We believe patients and clinicians deserve complete clarity about
            every external service that helps power Eleehia. Below is a full
            disclosure of our third-party service providers, what information
            they process, and the safeguards we enforce.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-500">
            <span className="clinical-mono">Last Reviewed: 2026-01</span>
            <span>·</span>
            <span>NDPA 2023 &amp; Healthcare Privacy Standards</span>
          </div>
        </header>

        {/* Core Commitments */}
        <Card className="border-[#C6DFD2] bg-[#EAF3EE]/50">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1D4E38]">
              <ShieldCheck className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Our Non-Negotiable Privacy Guarantees
            </div>
            <ul className="grid gap-2.5 text-xs leading-relaxed text-slate-700 sm:grid-cols-2">
              <li className="rounded-xl border border-[#C6DFD2]/80 bg-white/80 p-3">
                <strong className="text-slate-900">Never sold or monetised:</strong>{" "}
                Eleehia never sells, rents, or trades patient health records,
                lab results, or uploaded documents to advertisers or data brokers.
              </li>
              <li className="rounded-xl border border-[#C6DFD2]/80 bg-white/80 p-3">
                <strong className="text-slate-900">Patient-controlled sharing:</strong>{" "}
                Doctors, hospitals, labs, pharmacies, and family members only
                see records you explicitly authorise — and you can revoke access
                at any time.
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Processor List */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-normal text-slate-950">
            Third-Party Services &amp; Sub-Processors
          </h2>
          <div className="space-y-4">
            {THIRD_PARTY_PROCESSORS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.name}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                          <CardTitle className="text-base">
                            {item.name}
                          </CardTitle>
                          <p className="text-xs text-slate-500">
                            {item.category}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs leading-relaxed text-slate-600">
                    <p>
                      <strong className="text-slate-800">Purpose:</strong>{" "}
                      {item.purpose}
                    </p>
                    <p>
                      <strong className="text-slate-800">
                        Data Processed:
                      </strong>{" "}
                      {item.dataHandled}
                    </p>
                    <div className="rounded-xl border border-slate-100 bg-[#FAFBF9] p-3 text-slate-700">
                      <strong className="text-slate-900">
                        Security &amp; Privacy Safeguards:
                      </strong>{" "}
                      {item.safeguards}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Document Uploads & AI Disclosure */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <FileLock2 className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
            <h2 className="font-editorial text-xl font-normal text-slate-950">
              Medical Document &amp; Image Uploads for AI Reading
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            When you upload a lab report PDF or photo to Eleehia&apos;s Health
            Guide or Document Reader, the file is validated server-side (file
            signature, type, and 10 MB size ceiling) and processed to generate
            your plain-English explanation. Saving the uploaded file to your
            private Supabase medical vault is strictly optional and controlled
            by you on each upload.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs">
            <Link
              href="/cookie-policy"
              className="font-semibold text-[#2E6B4E] underline underline-offset-2 hover:text-[#1D4E38]"
            >
              Read our Cookie Policy
            </Link>
            <CookiePreferencesTrigger className="font-semibold text-[#2E6B4E] underline underline-offset-2 hover:text-[#1D4E38] cursor-pointer">
              Manage Cookie Preferences
            </CookiePreferencesTrigger>
          </div>
        </section>
      </div>
    </main>
  );
}
