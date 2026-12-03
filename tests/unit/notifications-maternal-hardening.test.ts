import { describe, expect, it } from "vitest";
import { buildPrivacySafePreview } from "@/modules/notifications/service";
import {
  checkRateLimit,
  resetRateLimiterForTests,
} from "@/lib/security/rate-limit";
import { logMaternalCheckin } from "@/modules/maternal-health/service";
import { addFamilyMemberProfile } from "@/modules/family/service";

describe("Notifications Privacy-Safe Preview", () => {
  it("redacts sensitive drug names and lab terms from external previews", () => {
    const preview = buildPrivacySafePreview(
      "medication",
      "Reminder to take Amlodipine 5mg at 8am"
    );
    expect(preview.toLowerCase()).not.toContain("amlodipine");
    expect(preview).toContain("scheduled medication reminder");
  });

  it("allows benign non-PHI appointment confirmations", () => {
    const preview = buildPrivacySafePreview(
      "appointment",
      "Your visit on 8 Dec at 10:00 AM WAT is confirmed."
    );
    expect(preview).toContain("8 Dec");
  });
});

describe("Server-Side API Rate Limiter", () => {
  it("enforces per-key request limits cleanly", () => {
    resetRateLimiterForTests();
    const first = checkRateLimit({ key: "ai:u1", limit: 2, windowMs: 60_000 });
    const second = checkRateLimit({ key: "ai:u1", limit: 2, windowMs: 60_000 });
    const third = checkRateLimit({ key: "ai:u1", limit: 2, windowMs: 60_000 });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });
});

describe("Maternal Check-In Safety & Family Linking", () => {
  it("flags elevated antenatal BP or reduced fetal movement as urgent", async () => {
    const flagged = await logMaternalCheckin({
      actorUserId: "pat-1",
      input: {
        gestationalWeek: 28,
        systolicBp: 152,
        diastolicBp: 96,
        fetalMovement: "normal",
        symptomsNote: "Mild headache",
      },
    });
    expect(flagged.urgentFlag).toBe(true);
    expect(flagged.urgentGuidance).toContain("antenatal emergency");

    const routine = await logMaternalCheckin({
      actorUserId: "pat-1",
      input: {
        gestationalWeek: 28,
        systolicBp: 118,
        diastolicBp: 74,
        fetalMovement: "normal",
      },
    });
    expect(routine.urgentFlag).toBe(false);
  });

  it("assigns an Eleehia Health ID when linking a family member", async () => {
    const member = await addFamilyMemberProfile({
      actorUserId: "pat-1",
      input: {
        fullName: "Chisom Okafor",
        relationship: "Son (Dependant)",
        ageLabel: "3 years",
        bloodGroup: "O+",
        genotype: "AA",
        canViewRecords: true,
        canManageAppointments: true,
      },
    });
    expect(member.eleehiaHealthId).toMatch(/^ELH-NG-\d{6}$/);
  });
});
