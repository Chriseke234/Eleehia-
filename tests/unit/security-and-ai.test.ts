import { describe, expect, it } from "vitest";
import {
  assertClinicalRecordAccess,
  canAccessWorkspace,
  getAccessibleWorkspaces,
} from "@/lib/security/rbac";
import { runEleehiaAI } from "@/modules/ai/engine";
import type { AuthenticatedActor } from "@/types/domain";

describe("Eleehia RBAC & Clinical Privacy Guards", () => {
  it("supports multi-role accounts (doctor who is also a patient)", () => {
    const workspaces = getAccessibleWorkspaces([
      "patient",
      "healthcare_professional",
    ]);
    expect(workspaces).toContain("patient");
    expect(workspaces).toContain("professional");
    expect(workspaces).not.toContain("admin");
    expect(canAccessWorkspace(["pharmacy_staff"], "pharmacy")).toBe(true);
    expect(canAccessWorkspace(["pharmacy_staff"], "hospital")).toBe(false);
  });

  it("denies platform_admin access to clinical records without explicit consent", () => {
    const adminActor: AuthenticatedActor = {
      userId: "admin-1",
      email: "admin@eleehia.ng",
      fullName: "Platform Admin",
      roles: ["platform_admin"],
      organisations: [],
    };

    const result = assertClinicalRecordAccess({
      actor: adminActor,
      patientUserId: "patient-1",
      hasActiveConsent: false,
      hasActiveCaregiverRelation: false,
    });

    expect(result.allowed).toBe(false);
    expect(result.context).toBe("denied_missing_consent");
  });

  it("allows patient self-access and explicit clinician consent", () => {
    const patientActor: AuthenticatedActor = {
      userId: "patient-1",
      email: "amara@eleehia.ng",
      fullName: "Amara Okafor",
      roles: ["patient"],
      organisations: [],
    };

    expect(
      assertClinicalRecordAccess({
        actor: patientActor,
        patientUserId: "patient-1",
        hasActiveConsent: false,
        hasActiveCaregiverRelation: false,
      })
    ).toEqual({ allowed: true, context: "patient_self" });

    expect(
      assertClinicalRecordAccess({
        actor: { ...patientActor, userId: "doctor-1", roles: ["healthcare_professional"] },
        patientUserId: "patient-1",
        hasActiveConsent: true,
        hasActiveCaregiverRelation: false,
      })
    ).toEqual({ allowed: true, context: "explicit_patient_consent" });
  });
});

describe("Eleehia Own AI Engine (eleehia-med-v1)", () => {
  it("triggers urgent-care escalation on red-flag chest pain symptoms", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "I have sudden crushing chest pain and shortness of breath.",
      },
    });

    expect(res.redFlagDetected).toBe(true);
    expect(res.urgencyLevel).toBe("urgent_care_escalation");
    expect(res.provenanceTag).toBe("ai_extracted");
    expect(res.summary).toContain("112");
  });

  it("parses structured lab metrics in document_reader mode", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "document_reader",
        message:
          "Haemoglobin: 12.6 g/dL, Fasting Glucose: 92 mg/dL, LDL Cholesterol: 134 mg/dL",
      },
    });

    expect(res.redFlagDetected).toBe(false);
    expect(res.keyFindings.some((f) => f.label.includes("Haemoglobin"))).toBe(true);
    expect(res.keyFindings.some((f) => f.label === "LDL Cholesterol")).toBe(true);
    expect(res.safetyDisclaimer).toContain("not a licensed doctor");
  });
});
