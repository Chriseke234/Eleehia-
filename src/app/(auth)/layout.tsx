import { BrandLogo } from "@/components/shared/brand-logo";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F9FAF8] flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md flex justify-center">
        <BrandLogo href="/" size="md" showTagline />
      </div>

      <main className="mx-auto my-8 w-full max-w-md">{children}</main>

      <footer className="mx-auto flex max-w-md items-center justify-center gap-2 text-center text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          Protected by Supabase Auth, Row-Level Security &amp; Eleehia Clinical
          Audit Controls.
        </span>
      </footer>
    </div>
  );
}
