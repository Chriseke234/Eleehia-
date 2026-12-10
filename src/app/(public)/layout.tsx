import Link from "next/link";
import { PublicNavbar } from "@/components/navigation/public-navbar";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CookiePreferencesTrigger } from "@/components/shared/cookie-preferences-trigger";
import { ShieldCheck } from "lucide-react";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-white">
      <PublicNavbar />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-slate-200/80 bg-[#FAFBF9]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-5">
            <div className="md:col-span-2 space-y-3">
              <BrandLogo href="/" size="sm" showTagline />
              <p className="max-w-md text-sm text-slate-600 leading-relaxed text-pretty">
                One calm, private home for your medical history, lab results,
                prescriptions, and care team — built for families and clinics
                across Nigeria and beyond.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                For Everyone
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link href="/patient" className="hover:text-emerald-800">Patients &amp; Families</Link></li>
                <li><Link href="/discover" className="hover:text-emerald-800">Find Doctors &amp; Hospitals</Link></li>
                <li><Link href="/patient/ai-companion" className="hover:text-emerald-800">Health Guide</Link></li>
                <li><Link href="/patient/maternal" className="hover:text-emerald-800">Maternal Care</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Care Providers
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link href="/professional" className="hover:text-emerald-800">Doctors</Link></li>
                <li><Link href="/hospital" className="hover:text-emerald-800">Hospitals &amp; Clinics</Link></li>
                <li><Link href="/laboratory" className="hover:text-emerald-800">Laboratories</Link></li>
                <li><Link href="/pharmacy" className="hover:text-emerald-800">Pharmacies</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Privacy &amp; Trust
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link href="/cookie-policy" className="hover:text-emerald-800">Cookie Policy</Link></li>
                <li><Link href="/third-party-disclosure" className="hover:text-emerald-800">Third-Party Disclosure</Link></li>
                <li><CookiePreferencesTrigger /></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Eleehia Health. All rights reserved.</p>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <ShieldCheck className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Private by default · You choose who sees your health records
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
