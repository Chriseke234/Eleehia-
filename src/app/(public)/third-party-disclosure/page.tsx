import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCard,
  Database,
  FileLock2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CookiePreferencesTrigger } from "@/components/shared/cookie-preferences-trigger";

export const metadata: Metadata = {
  title: "Third-Party Disclosure",
  description:
    "How Eleehia Health works with trusted cloud, document explanation, and payment partners while protecting patient privacy.",
};

const THIRD_PARTY_PROCESSORS = [
  {
    name: "Cloud Database, Authentication & Private File Storage",
    category: "Core Infrastructure Partner",
    icon: Database,
    dataHandled:
      "Account sign-in details, encrypted personal health records, and private medical documents stored in isolated per-user vaults.",
    purpose:
      "Secure account sign-in, reliable health record storage, real-time care updates, and time-limited private access to your uploaded medical files.",
    safeguards:
      "Strict patient-ownership access rules ensure only you — and care providers or family members you explicitly approve — can view your records. Private files are never publicly accessible.",
  },
  {
    name: "Language & Document Explanation Services",
    category: "Optional Health Guide & Report Reader",
    icon: FileText,
    dataHandled:
      "Only the question text, optional document or report you choose to upload, and minimised health context you explicitly share when asking for an explanation.",
    purpose:
      "Helps translate medical terminology, lab reports, and prescriptions into clear, plain-English explanations and suggested questions for your doctor.",
    safeguards:
      "Processed securely with strict safety checks and automatic urgent-care guidance when warning signs appear. Your records are never sold or used for advertising.",
  },
  {
    name: "Licensed Payment & Settlement Providers",
    category: "Healthcare Payments & Institutional Billing",
    icon: CreditCard,
    dataHandled:
      "Billing references, transaction amounts, and payment verification status for eligible consultations, hospital services, and institutional subscriptions.",
    purpose:
      "Processes healthcare payments securely and settles eligible earnings to verified doctors, hospitals, laboratories, and pharmacies.",
    safeguards:
      "Card and banking credentials are handled directly by licensed payment processors and verified server-side; Eleehia never stores raw card details.",
  },
] as const;

export default function ThirdPartyDisclosurePage() {
  return (
    <main className="bg-[#FAFBF9] py-12 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <header className="space-y-3 border-b border-slate-200/80 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
            Transparency &amp; Privacy
          </p>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
            Third-Party Disclosure
          </h1>
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
            We believe patients and care teams deserve clear, plain-language
            information about the categories of trusted partners that help power
            Eleehia, what data they handle, and how we protect your privacy.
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
            Categories of Service Partners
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

        {/* Document Uploads & Explanation Disclosure */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <FileLock2 className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
            <h2 className="font-editorial text-xl font-normal text-slate-950">
              Medical Document &amp; Image Uploads for Report Reading
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            When you upload a lab report PDF or photo to Eleehia&apos;s Health
            Guide or Document Reader, the file is checked for safety and
            processed to generate your plain-English explanation. Saving the
            uploaded file to your private Eleehia health vault is strictly
            optional and controlled by you on each upload.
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
