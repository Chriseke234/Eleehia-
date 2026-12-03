import type { Metadata } from "next";
import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";
import { DiscoveryExplorer } from "@/components/shared/discovery-explorer";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Find Verified Care",
  description:
    "Discover verified hospitals, clinics, diagnostic laboratories, pharmacies, and healthcare professionals on Eleehia.",
};

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const { institutions, doctors } = await getLiveDiscoveryCatalog();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-2xl space-y-2">
        <Badge variant="default">Verified Care Directory · Nigeria</Badge>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
          Find verified hospitals, labs, pharmacies &amp; doctors
        </h1>
        <p className="text-pretty text-sm text-slate-600 sm:text-base">
          Every listed provider is verified before appearing in Eleehia.
        </p>
      </div>

      <DiscoveryExplorer
        initialInstitutions={institutions}
        initialDoctors={doctors}
      />
    </div>
  );
}
