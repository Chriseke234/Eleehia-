import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runEleehiaAI } from "@/modules/ai/engine";
import {
  createEmptyProgressiveProfile,
  type ProgressivePatientProfile,
} from "@/modules/health-records/patient-profile";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";

const TEST_CATALOG: {
  institutions: DiscoveryHospital[];
  doctors: DiscoveryDoctor[];
} = {
  institutions: [
    {
      id: "hosp-cardio-1",
      name: "Premier Heart & Internal Medicine Centre",
      slug: "premier-heart-centre",
      orgType: "hospital",
      city: "Lagos",
      state: "Lagos",
      address: "10 Victoria Island, Lagos",
      phone: "+234 800 000 0001",
      specialties: ["cardiology", "internal medicine", "appointments", "clinical"],
      verified: true,
      connectEnabled: true,
      imageUrl: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3",
      rating: 4.9,
      openHours: "Verified Facility",
    },
    {
      id: "hosp-unverified-2",
      name: "Unverified Clinic Example",
      slug: "unverified-clinic",
      orgType: "clinic",
      city: "Lagos",
      state: "Lagos",
      address: "20 Lekki, Lagos",
      phone: "+234 800 000 0002",
      specialties: ["cardiology", "emergency"],
      verified: false,
      connectEnabled: false,
      imageUrl: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d",
      rating: 4.0,
      openHours: "Unverified",
    },
  ],
  doctors: [
    {
      id: "doc-1",
      fullName: "Dr. Adaeze Nwosu",
      specialty: "Cardiology",
      hospitalName: "Premier Heart & Internal Medicine Centre",
      city: "Lagos",
      state: "Lagos",
      licenseNumber: "MDCN-99881",
      yearsExperience: 12,
      consultationFeeNgn: 25000,
      languages: ["English"],
      nextAvailableSlot: "Check available times",
      verified: true,
      imageUrl: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d",
    },
  ],
};

describe("Phase 10 — Eleehia Personalised Health Intelligence (EPHI) Validation", () => {
  it("TEST 1 (Personalisation): uses recorded medical conditions & medications rather than generic output", async () => {
    const profile: ProgressivePatientProfile = {
      ...createEmptyProgressiveProfile(),
      chronicConditions: ["Hypertension"],
      currentMedications: ["Lisinopril 10mg daily"],
      allergies: ["Penicillin"],
      ageYears: 46,
    };

    const res = await runEleehiaAI({
      actorUserId: "patient-t1",
      patientProfile: profile,
      request: {
        mode: "companion",
        message: "I have been having a mild headache since this morning.",
      },
    });

    expect(res.personalisationNotes?.some((n) => n.includes("Hypertension"))).toBe(true);
    expect(res.summary).toContain("Hypertension");
    expect(res.summary).toContain("Lisinopril");
  });

  it("TEST 2 (Missing Information): asks concise follow-up questions when context is missing, without repeating known facts", async () => {
    const emptyProfile = createEmptyProgressiveProfile();
    const resMissing = await runEleehiaAI({
      actorUserId: "patient-t2a",
      patientProfile: emptyProfile,
      request: {
        mode: "companion",
        message: "Can I take Ibuprofen for body aches?",
      },
    });

    expect((resMissing.followUpQuestions ?? []).length).toBeGreaterThan(0);
    expect(
      resMissing.followUpQuestions?.some((q) => /allerg/i.test(q))
    ).toBe(true);

    const completeProfile: ProgressivePatientProfile = {
      ...createEmptyProgressiveProfile(),
      allergies: ["Sulfa drugs"],
      currentMedications: ["Metformin 500mg"],
    };

    const resKnown = await runEleehiaAI({
      actorUserId: "patient-t2b",
      patientProfile: completeProfile,
      request: {
        mode: "companion",
        message: "Can I take Ibuprofen for body aches?",
      },
    });

    expect(
      resKnown.followUpQuestions?.some((q) => /allerg/i.test(q))
    ).toBe(false);
  });

  it("TEST 3 (Different Patient Profiles): produces distinct tailored context for two different patients asking the same question", async () => {
    const pregnantPatient: ProgressivePatientProfile = {
      ...createEmptyProgressiveProfile(),
      pregnancyStatus: "pregnant",
      allergies: ["Aspirin"],
    };

    const asthmaPatient: ProgressivePatientProfile = {
      ...createEmptyProgressiveProfile(),
      sexAtBirth: "female",
      pregnancyStatus: "not_pregnant",
      chronicConditions: ["Asthma"],
    };

    const question = "Is Ibuprofen safe for my headache?";
    const [resA, resB] = await Promise.all([
      runEleehiaAI({
        actorUserId: "patient-a",
        patientProfile: pregnantPatient,
        request: { mode: "companion", message: question },
      }),
      runEleehiaAI({
        actorUserId: "patient-b",
        patientProfile: asthmaPatient,
        request: { mode: "companion", message: question },
      }),
    ]);

    expect(resA.summary).toContain("pregnant");
    expect(resA.summary).toContain("Aspirin");
    expect(resB.summary).toContain("Asthma");
    expect(resB.summary).not.toContain("recorded status (pregnant)");
    expect(resA.summary).not.toEqual(resB.summary);
  });

  it("TEST 4 (Hospital Recommendations): recommends verified matching facilities and excludes unverified ones", async () => {
    const profile: ProgressivePatientProfile = {
      ...createEmptyProgressiveProfile(),
      preferredCity: "Lagos",
      preferredState: "Lagos",
    };

    const res = await runEleehiaAI({
      actorUserId: "patient-t4",
      patientProfile: profile,
      catalogOverride: TEST_CATALOG,
      request: {
        mode: "companion",
        message: "Can you recommend a verified hospital in Lagos for high blood pressure and cardiology?",
      },
    });

    expect(res.facilityRecommendations?.length).toBe(1);
    const rec = res.facilityRecommendations![0];
    expect(rec.name).toBe("Premier Heart & Internal Medicine Centre");
    expect(rec.verified).toBe(true);
    expect(rec.consultationPriceLabel).toContain("25,000");
    expect(rec.reason).toContain("Lagos");
    expect(rec.bookHref).toBe("/patient/appointments");
  });

  it("TEST 5 (Unavailable Facility): communicates honestly without inventing facilities", async () => {
    const res = await runEleehiaAI({
      actorUserId: "patient-t5",
      patientProfile: createEmptyProgressiveProfile(),
      catalogOverride: { institutions: [], doctors: [] },
      request: {
        mode: "companion",
        message: "Recommend a verified dermatology hospital near me.",
      },
    });

    expect(res.facilityRecommendations).toEqual([]);
    expect(res.recommendationFallback).toBeTruthy();
    expect(res.broadenSearchSuggested).toBe(true);
  });

  it("TEST 6 (Emergency): prioritises urgent medical attention with zero unnecessary questions and no routine booking", async () => {
    const res = await runEleehiaAI({
      actorUserId: "patient-t6",
      patientProfile: createEmptyProgressiveProfile(),
      catalogOverride: TEST_CATALOG,
      request: {
        mode: "companion",
        message: "I have sudden crushing chest pain and severe difficulty breathing.",
      },
    });

    expect(res.redFlagDetected).toBe(true);
    expect(res.urgencyLevel).toBe("urgent_care_escalation");
    expect(res.summary).toContain("112");
    expect(res.followUpQuestions ?? []).toHaveLength(0);
    // Non-emergency hospitals must not be shown as emergency options or routine booking
    expect(res.facilityRecommendations ?? []).toHaveLength(0);
    expect(res.broadenSearchSuggested).toBe(false);
  });

  it("TEST 7 (Patient Privacy & Progressive Profile Suggestions): enforces strict self-only RLS in migration 0018 and requires confirmation before saving profile facts", async () => {
    const migrationSql = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/0018_ephi_profiles_and_conversations.sql"
      ),
      "utf8"
    );

    expect(migrationSql).toContain(
      "alter table public.ai_conversations enable row level security"
    );
    expect(migrationSql).toContain(
      "alter table public.ai_messages enable row level security"
    );
    expect(migrationSql).toContain(
      "alter table public.patient_health_profiles enable row level security"
    );
    expect(migrationSql).toContain("using (user_id = auth.uid())");
    // Ensure doctors/hospitals/admins are NOT granted automatic access to AI conversations
    expect(migrationSql).not.toContain("has_role('platform_admin')");

    const res = await runEleehiaAI({
      actorUserId: "patient-t7",
      patientProfile: createEmptyProgressiveProfile(),
      request: {
        mode: "companion",
        message: "I have asthma and I am allergic to penicillin. What should I watch out for?",
      },
    });

    expect((res.profileUpdateSuggestions ?? []).length).toBeGreaterThanOrEqual(1);
    expect(
      res.profileUpdateSuggestions?.some((s) => s.label.includes("Asthma"))
    ).toBe(true);
  });
});
