import type { Metadata } from "next";
import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";
import { DiscoveryExplorer } from "@/components/shared/discovery-explorer";

export const metadata: Metadata = {
  title: "Find Verified Care",
  description:
    "Discover verified hospitals, clinics, diagnostic laboratories, pharmacies, and healthcare professionals on Eleehia.",
};

/**
 * CRITICAL Optimization #2: Incremental Static Regeneration (60s).
 * Serves the public verified care directory from cache instead of hitting
 * remote Supabase on every single page load. Contains zero private PHI.
 */
export const revalidate = 60;

export default async function DiscoverPage() {
  const { institutions, doctors } = await getLiveDiscoveryCatalog();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Verified Care Directory · Nigeria
        </p>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.08]">
          Find verified hospitals, labs, pharmacies &amp; doctors
        </h1>
        <p className="text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
          Every listed provider and facility is verified before appearing in
          Eleehia.
        </p>
      </div>

      <DiscoveryExplorer
        initialInstitutions={institutions}
        initialDoctors={doctors}
      />
    </div>
  );
}
