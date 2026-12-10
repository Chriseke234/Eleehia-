import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";

/**
 * Live Care Discovery Module backed by Supabase PostgreSQL.
 * Queries verified `organisations` and `healthcare_professionals` directly
 * with zero hardcoded fictional people or clinics.
 */

const DEFAULT_FACILITY_IMAGES: Record<string, string> = {
  hospital:
    "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=80",
  clinic:
    "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80",
  laboratory:
    "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80",
  pharmacy:
    "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=80",
};

const DEFAULT_DOCTOR_IMAGE =
  "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80";

const REMOVED_DEMO_ORG_SLUGS = new Set([
  "lagoon-crest-specialist-hospital",
  "zankli-annex-abuja",
  "clina-lancet-ikeja",
  "medplus-yaba",
]);

export async function getLiveDiscoveryCatalog(params?: {
  query?: string;
  state?: string;
  orgType?: string;
}): Promise<{ institutions: DiscoveryHospital[]; doctors: DiscoveryDoctor[] }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { institutions: [], doctors: [] };
  }

  const [{ data: orgRows }, { data: profRows }] = await Promise.all([
    supabase
      .from("organisations")
      .select(
        "id, name, slug, org_type, city, state, address_line1, phone, verification_status, enabled_modules"
      )
      .eq("verification_status", "verified")
      .order("name", { ascending: true }),
    supabase
      .from("healthcare_professionals")
      .select(
        "id, title, specialty, license_number, years_experience, consultation_fee_ngn, languages, verification_status, user_profiles(full_name)"
      )
      .eq("verification_status", "verified")
      .order("created_at", { ascending: false }),
  ]);

  let institutions: DiscoveryHospital[] = (orgRows ?? [])
    .filter((row) => !REMOVED_DEMO_ORG_SLUGS.has(String(row.slug ?? "")))
    .map((row) => {
    const orgType = (row.org_type as DiscoveryHospital["orgType"]) || "hospital";
    const enabledModules = (row.enabled_modules as Record<string, boolean>) ?? {};
    return {
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      orgType,
      city: (row.city as string) || "Nigeria",
      state: (row.state as string) || "Nigeria",
      address: (row.address_line1 as string) || "Address available on booking",
      phone: (row.phone as string) || "Contact via Eleehia",
      specialties: Object.keys(enabledModules)
        .filter((k) => enabledModules[k])
        .map((k) => k.replace(/_/g, " ")),
      verified: true,
      connectEnabled: Boolean(enabledModules.eleehia_connect),
      imageUrl: DEFAULT_FACILITY_IMAGES[orgType] ?? DEFAULT_FACILITY_IMAGES.hospital,
      rating: 5.0,
      openHours: "Verified Facility",
    };
  });

  let doctors: DiscoveryDoctor[] = (profRows ?? []).map((row) => {
    const profileRel = row.user_profiles as
      | { full_name?: string }
      | Array<{ full_name?: string }>
      | null;
    const rawName = Array.isArray(profileRel)
      ? profileRel[0]?.full_name
      : profileRel?.full_name;
    const title = (row.title as string) || "Dr.";
    return {
      id: row.id as string,
      fullName: rawName ? `${title} ${rawName}` : `${title} Verified Clinician`,
      specialty: (row.specialty as string) || "General Medicine",
      hospitalName: "Verified Eleehia Practice",
      city: "Nigeria",
      state: "Nigeria",
      licenseNumber: (row.license_number as string) || "Verified",
      yearsExperience: (row.years_experience as number) || 0,
      consultationFeeNgn: (row.consultation_fee_ngn as number) || 0,
      languages: (row.languages as string[]) || ["English"],
      nextAvailableSlot: "Check available times",
      verified: true,
      imageUrl: DEFAULT_DOCTOR_IMAGE,
    };
  });

  const q = (params?.query ?? "").trim().toLowerCase();
  const state = (params?.state ?? "").trim().toLowerCase();
  const orgType = (params?.orgType ?? "").trim().toLowerCase();

  if (q || (state && state !== "all") || (orgType && orgType !== "all")) {
    institutions = institutions.filter((item) => {
      const matchesQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.specialties.some((s) => s.toLowerCase().includes(q));
      const matchesState = !state || state === "all" || item.state.toLowerCase() === state;
      const matchesType = !orgType || orgType === "all" || item.orgType === orgType;
      return matchesQ && matchesState && matchesType;
    });

    doctors = doctors.filter((doc) => {
      const matchesQ =
        !q ||
        doc.fullName.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q);
      const matchesState = !state || state === "all" || doc.state.toLowerCase() === state;
      return matchesQ && matchesState;
    });
  }

  return { institutions, doctors };
}
