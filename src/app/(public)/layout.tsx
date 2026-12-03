import Link from "next/link";
import { PublicNavbar } from "@/components/navigation/public-navbar";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ShieldCheck } from "lucide-react";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2 space-y-3">
              <BrandLogo href="/" size="sm" showTagline />
              <p className="max-w-md text-sm text-slate-500 leading-relaxed">
                A unified, AI-powered healthcare ecosystem connecting patients,
                clinicians, hospitals, laboratories, and pharmacies — built for
                Nigeria and architected for global healthcare interoperability.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Workspaces
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link href="/patient" className="hover:text-emerald-700">Patient &amp; Family</Link></li>
                <li><Link href="/professional" className="hover:text-emerald-700">Healthcare Professionals</Link></li>
                <li><Link href="/hospital" className="hover:text-emerald-700">Hospitals &amp; Clinics</Link></li>
                <li><Link href="/laboratory" className="hover:text-emerald-700">Laboratories</Link></li>
                <li><Link href="/pharmacy" className="hover:text-emerald-700">Pharmacies</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Platform
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link href="/discover" className="hover:text-emerald-700">Find Hospitals &amp; Doctors</Link></li>
                <li><Link href="/patient/ai-companion" className="hover:text-emerald-700">Eleehia AI Companion</Link></li>
                <li><Link href="/admin" className="hover:text-emerald-700">Governance &amp; Admin</Link></li>
                <li><Link href="/login" className="hover:text-emerald-700">Sign In</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Eleehia Health Systems. All rights reserved.</p>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Privacy by design · Explicit patient consent · Audit-logged access
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
