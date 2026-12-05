import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/types/domain";
import {
  assertClinicalRecordAccess,
  evaluatePortalAccess,
  getAccessibleWorkspaces,
} from "@/lib/security/rbac";
import {
  canHospitalAccessAffiliation,
  evaluateAffiliationTransition,
} from "@/modules/professionals/affiliations";
import {
  buildClinicalAmendment,
  canAccessOrganisationOperationalData,
  canDoctorAccessPatientRecord,
} from "@/modules/clinical/provenance";
import {
  evaluateDirectionalShareAccess,
  type DirectionalSharePermission,
} from "@/modules/family/sharing";
import { calculateTransactionCommission } from "@/modules/commercial/commissions";
import {
  assertBalancedPostingGroup,
  buildSubscriptionLedgerEntries,
  buildTransactionLedgerEntries,
} from "@/modules/commercial/ledger";
import {
  checkWebhookIdempotency,
  normalizePaystackWebhook,
  verifyPaystackSignature,
} from "@/modules/commercial/webhooks";
import {
  evaluateAdminProvisioningRequest,
  evaluateSuperAdminRemoval,
} from "@/modules/administration/governance";

const patientActor: AuthenticatedActor = {
  userId: "user-patient-1",
  email: "amara@example.com",
  fullName: "Amara Okafor",
  roles: ["patient"],
  accountStatus: "active",
  organisations: [],
};

const doctorActor: AuthenticatedActor = {
  userId: "user-doctor-1",
  email: "dr.eze@practice.ng",
  fullName: "Dr. Chinedu Eze",
  roles: ["healthcare_professional", "patient"],
  accountStatus: "active",
  organisations: [
    {
      organisationId: "hosp-a",
      organisationName: "Lagoon Hospital",
      role: "healthcare_professional",
    },
    {
      organisationId: "hosp-b",
      organisationName: "Reddington Hospital",
      role: "healthcare_professional",
    },
  ],
};

const hospitalAAdmin: AuthenticatedActor = {
  userId: "user-hosp-a",
  email: "admin@lagoon.ng",
  fullName: "Lagoon Admin",
  roles: ["hospital_owner"],
  accountStatus: "active",
  organisations: [
    {
      organisationId: "hosp-a",
      organisationName: "Lagoon Hospital",
      role: "hospital_owner",
    },
  ],
};

const superAdminActor: AuthenticatedActor = {
  userId: "user-super-admin",
  email: "founder@eleehia.com",
  fullName: "Eleehia Super Admin",
  roles: ["super_admin"],
  accountStatus: "active",
  organisations: [],
};

const delegatedAdminActor: AuthenticatedActor = {
  userId: "user-delegated-admin",
  email: "ops@eleehia.com",
  fullName: "Eleehia Ops Admin",
  roles: ["platform_admin"],
  accountStatus: "active",
  adminPermissions: ["admin_provisioning", "doctor_verification", "hospital_verification"],
  organisations: [],
};

describe("Revision 1.1 Acceptance Criteria (1–22)", () => {
  it("AC #1–#4: denies patient access to /doctor, /hospital, /admin and blocks URL bypass", () => {
    expect(getAccessibleWorkspaces(patientActor.roles)).toEqual(["patient"]);

    const docAttempt = evaluatePortalAccess(patientActor, "professional");
    expect(docAttempt.allowed).toBe(false);
    if (!docAttempt.allowed) {
      expect(docAttempt.reason).toBe("forbidden_role");
      expect(docAttempt.redirectTo).toBe("/patient?access=denied");
    }

    const hospAttempt = evaluatePortalAccess(patientActor, "hospital");
    expect(hospAttempt.allowed).toBe(false);

    const adminAttempt = evaluatePortalAccess(patientActor, "admin");
    expect(adminAttempt.allowed).toBe(false);

    const unauthAdmin = evaluatePortalAccess(null, "admin");
    expect(unauthAdmin.allowed).toBe(false);
    if (!unauthAdmin.allowed) {
      expect(unauthAdmin.redirectTo).toBe("/admin/login");
    }
  });

  it("AC #5–#7: supports independent doctors, multi-hospital affiliations, and mutual approval", () => {
    // Pending -> active requires BOTH doctor acceptance and hospital approval
    const missingDoctor = evaluateAffiliationTransition({
      currentStatus: "pending",
      targetStatus: "active",
      doctorAccepted: false,
      hospitalApproved: true,
    });
    expect(missingDoctor.valid).toBe(false);

    const mutualApproved = evaluateAffiliationTransition({
      currentStatus: "pending",
      targetStatus: "active",
      doctorAccepted: true,
      hospitalApproved: true,
    });
    expect(mutualApproved.valid).toBe(true);

    // Hospital A cannot see Hospital B's affiliation or the doctor's independent practice (null org)
    expect(canHospitalAccessAffiliation(["hosp-a"], "hosp-a")).toBe(true);
    expect(canHospitalAccessAffiliation(["hosp-a"], "hosp-b")).toBe(false);
    expect(canHospitalAccessAffiliation(["hosp-a"], null)).toBe(false);
  });

  it("AC #8–#10: enforces isolated hospital workspaces and blocks blanket doctor patient access", () => {
    expect(canAccessOrganisationOperationalData(hospitalAAdmin, "hosp-a")).toBe(true);
    expect(canAccessOrganisationOperationalData(hospitalAAdmin, "hosp-b")).toBe(false);

    const unassigned = canDoctorAccessPatientRecord({
      actor: doctorActor,
      patientId: "patient-other",
      assignedCarePatientIds: ["patient-1"],
      consentedPatientIds: [],
    });
    expect(unassigned.allowed).toBe(false);

    const assigned = canDoctorAccessPatientRecord({
      actor: doctorActor,
      patientId: "patient-1",
      assignedCarePatientIds: ["patient-1"],
      consentedPatientIds: [],
    });
    expect(assigned.allowed).toBe(true);
  });

  it("AC #11–#12: family sharing is strictly directional, category-scoped, and revocable", () => {
    const permissions: DirectionalSharePermission[] = [
      {
        id: "perm-a-to-b",
        ownerUserId: "user-a",
        ownerPatientId: "patient-a",
        recipientUserId: "user-b",
        categories: ["medications", "lab_results"],
        isActive: true,
        expiresAt: null,
        revokedAt: null,
      },
    ];

    // B can read A's medications
    expect(
      evaluateDirectionalShareAccess({
        ownerUserId: "user-a",
        accessorUserId: "user-b",
        requestedCategory: "medications",
        permissions,
      }).allowed
    ).toBe(true);

    // B cannot read A's unshared diagnoses
    expect(
      evaluateDirectionalShareAccess({
        ownerUserId: "user-a",
        accessorUserId: "user-b",
        requestedCategory: "diagnoses",
        permissions,
      }).allowed
    ).toBe(false);

    // Directionality: A CANNOT read B's medications just because A shared with B
    expect(
      evaluateDirectionalShareAccess({
        ownerUserId: "user-b",
        accessorUserId: "user-a",
        requestedCategory: "medications",
        permissions,
      }).allowed
    ).toBe(false);

    // Revocation immediately blocks access
    permissions[0].revokedAt = new Date().toISOString();
    expect(
      evaluateDirectionalShareAccess({
        ownerUserId: "user-a",
        accessorUserId: "user-b",
        requestedCategory: "medications",
        permissions,
      }).allowed
    ).toBe(false);
  });

  it("AC #13–#15 & #21: enforces two-tier admin governance and blocks blanket admin clinical access", () => {
    // Public / patient cannot provision admins
    expect(
      evaluateAdminProvisioningRequest({
        actor: patientActor,
        targetEmail: "new@eleehia.com",
        targetTier: "delegated_admin",
        requestedPermissions: ["doctor_verification"],
      }).allowed
    ).toBe(false);

    // Super admin can provision delegated or super admins
    expect(
      evaluateAdminProvisioningRequest({
        actor: superAdminActor,
        targetEmail: "new@eleehia.com",
        targetTier: "delegated_admin",
        requestedPermissions: ["financial_operations"],
      }).allowed
    ).toBe(true);

    // Delegated admin can provision within own assigned permissions
    expect(
      evaluateAdminProvisioningRequest({
        actor: delegatedAdminActor,
        targetEmail: "verifier@eleehia.com",
        targetTier: "delegated_admin",
        requestedPermissions: ["doctor_verification"],
      }).allowed
    ).toBe(true);

    // Delegated admin CANNOT grant super_admin or unheld financial permissions or self-escalate
    expect(
      evaluateAdminProvisioningRequest({
        actor: delegatedAdminActor,
        targetEmail: "bad@eleehia.com",
        targetTier: "super_admin",
        requestedPermissions: ["doctor_verification"],
      }).allowed
    ).toBe(false);

    expect(
      evaluateAdminProvisioningRequest({
        actor: delegatedAdminActor,
        targetEmail: "bad@eleehia.com",
        targetTier: "delegated_admin",
        requestedPermissions: ["financial_operations"],
      }).allowed
    ).toBe(false);

    expect(
      evaluateAdminProvisioningRequest({
        actor: delegatedAdminActor,
        targetUserId: delegatedAdminActor.userId,
        targetEmail: delegatedAdminActor.email,
        targetTier: "delegated_admin",
        requestedPermissions: ["doctor_verification"],
      }).allowed
    ).toBe(false);

    // Cannot remove last active super admin
    expect(
      evaluateSuperAdminRemoval({
        actor: superAdminActor,
        targetIsSuperAdmin: true,
        activeSuperAdminCount: 1,
      }).allowed
    ).toBe(false);

    // Platform admin does NOT automatically get clinical record access without logged purpose
    expect(
      assertClinicalRecordAccess({
        actor: superAdminActor,
        patientUserId: "user-patient-1",
        hasActiveConsent: false,
        hasActiveCaregiverRelation: false,
      }).allowed
    ).toBe(false);
  });

  it("AC #16–#18: calculates commissions accurately and keeps subscription & commission ledgers balanced and separate", () => {
    const calc = calculateTransactionCommission({
      grossAmount: 15000,
      processingFeeAmount: 300,
      rule: {
        id: "rule-consult-10",
        code: "default_doctor_consult",
        serviceCategory: "doctor_consultation",
        isCommissionable: true,
        commissionRate: 0.1,
        processingFeeBearer: "provider",
      },
    });

    expect(calc.eleehiaCommission).toBe(1500);
    expect(calc.providerProcessingFeeDeduction).toBe(300);
    expect(calc.providerSettlement).toBe(13200);

    const txLedger = buildTransactionLedgerEntries({
      transactionId: "tx-1001",
      calculation: calc,
    });
    expect(assertBalancedPostingGroup(txLedger).balanced).toBe(true);
    expect(
      txLedger.some((e) => e.accountCode === "eleehia_commission_revenue")
    ).toBe(true);

    const subLedger = buildSubscriptionLedgerEntries({
      subscriptionInvoiceId: "inv-2001",
      amount: 220000,
      hospitalName: "Lagoon Hospital",
    });
    expect(assertBalancedPostingGroup(subLedger).balanced).toBe(true);
    expect(
      subLedger.some((e) => e.accountCode === "eleehia_subscription_revenue")
    ).toBe(true);
    expect(
      subLedger.some((e) => e.accountCode === "eleehia_commission_revenue")
    ).toBe(false);

    // Non-commissionable service yields 0 commission
    const exempt = calculateTransactionCommission({
      grossAmount: 10000,
      rule: {
        id: "rule-exempt",
        code: "non_commissionable_exempt",
        serviceCategory: "non_commissionable_service",
        isCommissionable: false,
        commissionRate: 0.1,
        processingFeeBearer: "platform",
      },
    });
    expect(exempt.eleehiaCommission).toBe(0);
    expect(exempt.providerSettlement).toBe(10000);
  });

  it("AC #19: verifies Paystack HMAC-SHA512 webhook signatures and enforces idempotency", () => {
    const secret = "sk_test_eleehia_secret_key";
    const rawBody = JSON.stringify({
      event: "charge.success",
      data: { id: 987654, reference: "ELH-TX-001", amount: 1500000, currency: "NGN" },
    });
    const validSig = crypto
      .createHmac("sha512", secret)
      .update(rawBody, "utf8")
      .digest("hex");

    expect(verifyPaystackSignature(rawBody, validSig, secret)).toBe(true);
    expect(verifyPaystackSignature(rawBody, "forged_signature", secret)).toBe(false);

    const normalized = normalizePaystackWebhook(JSON.parse(rawBody));
    expect(normalized.amountMajorUnit).toBe(15000);
    expect(normalized.transactionReference).toBe("ELH-TX-001");

    const seen = new Set<string>();
    expect(
      checkWebhookIdempotency(seen, normalized.provider, normalized.providerEventId)
        .isDuplicate
    ).toBe(false);
    expect(
      checkWebhookIdempotency(seen, normalized.provider, normalized.providerEventId)
        .isDuplicate
    ).toBe(true);
  });

  it("AC #20: preserves clinical record source, author, and explicit amendment history", () => {
    const amended = buildClinicalAmendment({
      existing: {
        sourceOrganisationId: "hosp-a",
        authorProfessionalId: "prof-1",
        patientId: "patient-1",
        provenance: "clinician_authored",
        verificationStatus: "verified",
        createdAt: "2026-12-01T09:00:00Z",
        amendedAt: null,
        amendmentReason: null,
        accessContext: "active_care_relationship",
      },
      reason: "Updated blood pressure reading after repeat cuff measurement.",
    });

    expect(amended.ok).toBe(true);
    expect(amended.updated?.sourceOrganisationId).toBe("hosp-a");
    expect(amended.updated?.authorProfessionalId).toBe("prof-1");
    expect(amended.updated?.amendedAt).toBeTruthy();
    expect(amended.updated?.amendmentReason).toContain("repeat cuff");
  });
});
