import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getHospitalCommercialAndAffiliations } from "@/modules/hospitals/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { HospitalCommercialPanel } from "@/components/hospital/hospital-commercial-panel";

export const dynamic = "force-dynamic";

export default async function HospitalBillingPage() {
  const actor = await requirePortalAccess("hospital");
  const [commercial, integrations] = await Promise.all([
    getHospitalCommercialAndAffiliations(actor),
    getConnectIntegrations(),
  ]);

  const activeAffiliatedDoctorsCount = commercial.affiliations.filter(
    (a) => a.status === "active"
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Commercial &amp; Integrations
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Billing, Settlements &amp; Connect
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Track consultation payouts separately from institutional software
          subscriptions, and manage optional Eleehia Connect adapters.
        </p>
      </div>

      <HospitalCommercialPanel
        activePlanName={commercial.activePlanName}
        subscriptionStatus={commercial.subscriptionStatus}
        availablePlans={commercial.availablePlans}
        unsettledSettlementsNgn={commercial.unsettledSettlementsNgn}
        completedSettlementsNgn={commercial.completedSettlementsNgn}
        activeAffiliatedDoctorsCount={activeAffiliatedDoctorsCount}
        integrations={integrations}
      />
    </div>
  );
}
