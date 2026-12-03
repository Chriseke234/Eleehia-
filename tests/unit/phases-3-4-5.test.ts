import { describe, expect, it } from "vitest";
import { runClinicalAdminAssist } from "@/modules/ai/clinical-assist";
import { issueAuditedPrescription } from "@/modules/clinical/service";
import { transitionLabOrder } from "@/modules/laboratories/service";
import { recordPharmacyDispensing } from "@/modules/pharmacies/service";
import { processVerificationDecision } from "@/modules/administration/service";
import { runEleehiaConnectSync } from "@/modules/integrations/service";
import type { AuthenticatedActor } from "@/types/domain";

const makeActor = (roles: AuthenticatedActor["roles"]): AuthenticatedActor => ({
  userId: "actor-test-1",
  email: "actor@eleehia.ng",
  fullName: "Test Clinician",
  roles,
  organisations: [],
});

describe("Phase 3: Eleehia AI Clinical Admin Assist", () => {
  it("generates an AI-tagged SOAP draft requiring clinician sign-off", async () => {
    const res = await runClinicalAdminAssist({
      actorUserId: "doc-1",
      request: {
        patientName: "Amara Okafor",
        chiefComplaint: "Blood pressure follow-up",
        rawNotes: "Patient adherent to Amlodipine. Repeat lipid panel ordered.",
        vitals: "BP 146/92 mmHg",
      },
    });

    expect(res.provenanceTag).toBe("ai_extracted");
    expect(res.requiresClinicianSignOff).toBe(true);
    expect(res.soapSummary.assessmentDraft).toContain("Elevated blood pressure");
    expect(res.soapSummary.planDraft).toContain("diagnostic investigations");
  });
});

describe("Phase 4: Clinical, Laboratory & Pharmacy Guards", () => {
  it("blocks prescriptions from non-clinicians and without active patient consent", async () => {
    const nonClinician = await issueAuditedPrescription({
      actor: makeActor(["patient"]),
      input: {
        patientId: "pat-001",
        patientName: "Amara Okafor",
        medicationName: "Amlodipine 5mg",
        dosage: "1 tab",
        frequency: "OD",
        durationDays: 30,
        instructions: "Take in the morning",
        hasVerifiedConsent: true,
      },
    });
    expect(nonClinician.ok).toBe(false);

    const noConsent = await issueAuditedPrescription({
      actor: makeActor(["healthcare_professional"]),
      input: {
        patientId: "pat-001",
        patientName: "Amara Okafor",
        medicationName: "Amlodipine 5mg",
        dosage: "1 tab",
        frequency: "OD",
        durationDays: 30,
        instructions: "Take in the morning",
        hasVerifiedConsent: false,
      },
    });
    expect(noConsent.ok).toBe(false);

    const valid = await issueAuditedPrescription({
      actor: makeActor(["healthcare_professional"]),
      input: {
        patientId: "pat-001",
        patientName: "Amara Okafor",
        medicationName: "Amlodipine 5mg",
        dosage: "1 tab",
        frequency: "OD",
        durationDays: 30,
        instructions: "Take in the morning",
        hasVerifiedConsent: true,
      },
    });
    expect(valid.ok).toBe(true);
  });

  it("restricts laboratory result release to laboratory_admin", async () => {
    const staffRelease = await transitionLabOrder({
      actor: makeActor(["laboratory_staff"]),
      orderId: "lab-ord-1",
      input: { nextStage: "released" },
    });
    expect(staffRelease.ok).toBe(false);

    const adminRelease = await transitionLabOrder({
      actor: makeActor(["laboratory_admin"]),
      orderId: "lab-ord-1",
      input: { nextStage: "released" },
    });
    expect(adminRelease.ok).toBe(true);
  });

  it("enforces pharmacy role for dispensing records", async () => {
    const denied = await recordPharmacyDispensing({
      actor: makeActor(["patient"]),
      input: {
        prescriptionId: "rx-9001",
        patientHealthId: "ELH-NG-849201",
        medicationName: "Amlodipine 5mg",
        quantityDispensed: 30,
        counselingNotes: "Take once daily after breakfast.",
      },
    });
    expect(denied.ok).toBe(false);

    const allowed = await recordPharmacyDispensing({
      actor: makeActor(["pharmacy_staff"]),
      input: {
        prescriptionId: "rx-9001",
        patientHealthId: "ELH-NG-849201",
        medicationName: "Amlodipine 5mg",
        quantityDispensed: 30,
        counselingNotes: "Take once daily after breakfast.",
      },
    });
    expect(allowed.ok).toBe(true);
  });
});

describe("Phase 5: Admin Verification & Eleehia Connect", () => {
  it("requires admin or verification_officer role to approve credentials", async () => {
    const denied = await processVerificationDecision({
      actor: makeActor(["hospital_admin"]),
      verificationId: "ver-101",
      input: { decision: "verified", reviewNotes: "Checked credentials." },
    });
    expect(denied.ok).toBe(false);

    const approved = await processVerificationDecision({
      actor: makeActor(["verification_officer"]),
      verificationId: "ver-101",
      input: { decision: "verified", reviewNotes: "HEFAMAA number verified." },
    });
    expect(approved.ok).toBe(true);
  });

  it("enforces Eleehia Connect capability matrix per integration", async () => {
    const sampleIntegrations = [
      {
        id: "int-lancet-lis",
        organisationName: "Lab Connector",
        systemName: "MedLab LIS Connector",
        protocol: "rest_api" as const,
        status: "active" as const,
        credentialsEncrypted: true as const,
        capabilities: {
          patient_matching: true,
          appointments: false,
          lab_results: true,
          prescriptions: false,
        },
        lastSyncedAt: new Date().toISOString(),
        lastError: null,
      },
    ];

    const unsupported = await runEleehiaConnectSync({
      actor: makeActor(["hospital_admin"]),
      input: {
        integrationId: "int-lancet-lis",
        capability: "appointments",
      },
      availableIntegrations: sampleIntegrations,
    });
    expect(unsupported.ok).toBe(false);

    const supported = await runEleehiaConnectSync({
      actor: makeActor(["hospital_admin"]),
      input: {
        integrationId: "int-lancet-lis",
        capability: "lab_results",
      },
      availableIntegrations: sampleIntegrations,
    });
    expect(supported.ok).toBe(true);
  });
});
