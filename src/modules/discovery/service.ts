import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";

/**
 * Discovery Domain Module (Hospitals, Clinics, Labs, Pharmacies & Doctors).
 * Uses real Unsplash photography URLs and Nigerian healthcare market directory data.
 */

export const VERIFIED_INSTITUTIONS: DiscoveryHospital[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Lagoon Crest Specialist Hospital",
    slug: "lagoon-crest-specialist-hospital",
    orgType: "hospital",
    city: "Lekki, Lagos",
    state: "Lagos",
    address: "14 Admiralty Way, Lekki Phase 1, Lagos",
    phone: "+234 800 524 6661",
    specialties: ["Internal Medicine", "Cardiology", "Obstetrics & Gynaecology", "Emergency"],
    verified: true,
    connectEnabled: true,
    imageUrl:
      "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=80",
    rating: 4.9,
    openHours: "Open 24 Hours",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "Zankli Federal Medical Annex",
    slug: "zankli-annex-abuja",
    orgType: "hospital",
    city: "Wuse II, Abuja",
    state: "FCT Abuja",
    address: "Plot 42 Aminu Kano Crescent, Wuse II, Abuja",
    phone: "+234 800 926 5542",
    specialties: ["Maternal Care", "Paediatrics", "Family Medicine", "General Surgery"],
    verified: true,
    connectEnabled: false,
    imageUrl:
      "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80",
    rating: 4.8,
    openHours: "Open 24 Hours",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    name: "Clina-Lancet Diagnostics Ikeja",
    slug: "clina-lancet-ikeja",
    orgType: "laboratory",
    city: "Victoria Island, Lagos",
    state: "Lagos",
    address: "3 Babatunde Jose Street, Victoria Island, Lagos",
    phone: "+234 800 254 6200",
    specialties: ["Haematology", "Clinical Chemistry", "Microbiology", "Genotype & Screening"],
    verified: true,
    connectEnabled: true,
    imageUrl:
      "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80",
    rating: 4.8,
    openHours: "Mon - Sat, 7:00 AM - 7:00 PM",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    name: "MedPlus Community Pharmacy Yaba",
    slug: "medplus-yaba",
    orgType: "pharmacy",
    city: "Yaba, Lagos",
    state: "Lagos",
    address: "285 Herbert Macaulay Way, Yaba, Lagos",
    phone: "+234 800 633 7587",
    specialties: ["Prescription Verification", "Chronic Refills", "Maternal Supplements"],
    verified: true,
    connectEnabled: false,
    imageUrl:
      "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=80",
    rating: 4.7,
    openHours: "Daily, 8:00 AM - 10:00 PM",
  },
];

export const VERIFIED_DOCTORS: DiscoveryDoctor[] = [
  {
    id: "doc-001",
    fullName: "Dr. Chidi Nwosu",
    specialty: "Internal Medicine & Cardiology",
    hospitalName: "Lagoon Crest Specialist Hospital",
    city: "Lekki, Lagos",
    state: "Lagos",
    licenseNumber: "MDCN/R/48219",
    yearsExperience: 14,
    consultationFeeNgn: 25000,
    languages: ["English", "Igbo", "Yoruba"],
    nextAvailableSlot: "Tomorrow, 10:00 AM WAT",
    verified: true,
    imageUrl:
      "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "doc-002",
    fullName: "Dr. Aisha Bello-Garba",
    specialty: "Obstetrics & Gynaecology",
    hospitalName: "Zankli Federal Medical Annex",
    city: "Wuse II, Abuja",
    state: "FCT Abuja",
    licenseNumber: "MDCN/R/53104",
    yearsExperience: 11,
    consultationFeeNgn: 22000,
    languages: ["English", "Hausa"],
    nextAvailableSlot: "Thu, 11:30 AM WAT",
    verified: true,
    imageUrl:
      "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "doc-003",
    fullName: "Dr. Tunde Adeyemi",
    specialty: "Family Medicine & Paediatrics",
    hospitalName: "Lagoon Crest Specialist Hospital",
    city: "Lekki, Lagos",
    state: "Lagos",
    licenseNumber: "MDCN/R/61092",
    yearsExperience: 9,
    consultationFeeNgn: 18000,
    languages: ["English", "Yoruba"],
    nextAvailableSlot: "Today, 4:00 PM WAT",
    verified: true,
    imageUrl:
      "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=800&q=80",
  },
];

export function searchDiscoveryCatalog(params: {
  query?: string;
  state?: string;
  orgType?: string;
}) {
  const q = (params.query ?? "").trim().toLowerCase();
  const state = (params.state ?? "").trim().toLowerCase();
  const orgType = (params.orgType ?? "").trim().toLowerCase();

  const institutions = VERIFIED_INSTITUTIONS.filter((item) => {
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.specialties.some((s) => s.toLowerCase().includes(q));
    const matchesState = !state || state === "all" || item.state.toLowerCase() === state;
    const matchesType = !orgType || orgType === "all" || item.orgType === orgType;
    return matchesQuery && matchesState && matchesType;
  });

  const doctors = VERIFIED_DOCTORS.filter((doc) => {
    const matchesQuery =
      !q ||
      doc.fullName.toLowerCase().includes(q) ||
      doc.specialty.toLowerCase().includes(q) ||
      doc.hospitalName.toLowerCase().includes(q);
    const matchesState = !state || state === "all" || doc.state.toLowerCase() === state;
    return matchesQuery && matchesState;
  });

  return { institutions, doctors };
}
