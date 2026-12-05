import { beforeEach, describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/types/domain";
import {
  authorizePatientObjectAccess,
  authorizeTransactionObjectAccess,
  OPAQUE_ACCESS_DENIED,
} from "@/lib/security/object-access";
import {
  MAX_MEDICAL_DOCUMENT_BYTES,
  validateMedicalDocumentUpload,
} from "@/lib/security/document-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  computeProgressiveAuthDelayMs,
  resetRateLimiterForTests,
} from "@/lib/security/rate-limit";
import {
  isSafeInternalRedirect,
  isSensitiveRoutePath,
  validateCsrfOrigin,
} from "@/lib/security/http-protection";
import { sanitizeSecurityMetadata } from "@/lib/security/monitor";

const patientA: AuthenticatedActor = {
  userId: "user-patient-a",
  email: "a@example.com",
  fullName: "Patient A",
  roles: ["patient"],
  accountStatus: "active",
  organisations: [],
};

const hospitalAAdmin: AuthenticatedActor = {
  userId: "user-hosp-a",
  email: "admin@hosp-a.ng",
  fullName: "Hospital A Admin",
  roles: ["hospital_owner"],
  accountStatus: "active",
  organisations: [
    { organisationId: "org-a", organisationName: "Hospital A", role: "hospital_owner" },
  ],
};

const financeAdmin: AuthenticatedActor = {
  userId: "user-fin-admin",
  email: "finance@eleehia.com",
  fullName: "Finance Admin",
  roles: ["platform_admin"],
  accountStatus: "active",
  adminPermissions: ["financial_operations"],
  organisations: [],
};

describe("Security Specification — Object-Level Access Control (IDOR)", () => {
  it("blocks Patient A from reading, editing, or deleting Patient B's records with opaque 403", () => {
    for (const op of ["read", "write", "delete"] as const) {
      const verdict = authorizePatientObjectAccess({
        actor: patientA,
        resourceOwnerUserId: "user-patient-b",
        category: "lab_results",
        operation: op,
      });
      expect(verdict.allowed).toBe(false);
      expect(verdict.httpStatus).toBe(403);
      expect(verdict.publicError).toBe(OPAQUE_ACCESS_DENIED);
    }
  });

  it("blocks Hospital A from viewing Hospital B's financial transactions while allowing financial admins", () => {
    const crossOrg = authorizeTransactionObjectAccess({
      actor: hospitalAAdmin,
      payerUserId: "user-patient-b",
      recipientProfessionalUserId: "user-doc-other",
      recipientOrganisationId: "org-b",
    });
    expect(crossOrg.allowed).toBe(false);
    expect(crossOrg.httpStatus).toBe(403);

    const ownOrg = authorizeTransactionObjectAccess({
      actor: hospitalAAdmin,
      payerUserId: "user-patient-b",
      recipientProfessionalUserId: null,
      recipientOrganisationId: "org-a",
    });
    expect(ownOrg.allowed).toBe(true);

    const adminView = authorizeTransactionObjectAccess({
      actor: financeAdmin,
      payerUserId: "user-patient-b",
      recipientProfessionalUserId: null,
      recipientOrganisationId: "org-b",
    });
    expect(adminView.allowed).toBe(true);
  });
});

describe("Security Specification — Medical Document Upload Validation", () => {
  it("accepts genuine PDF and PNG medical documents", () => {
    const pdf = validateMedicalDocumentUpload({
      fileName: "blood-panel-2026.pdf",
      mimeType: "application/pdf",
      sizeBytes: 240_000,
      headerBytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), // %PDF-
    });
    expect(pdf.valid).toBe(true);

    const png = validateMedicalDocumentUpload({
      fileName: "xray-scan.png",
      mimeType: "image/png",
      sizeBytes: 512_000,
      headerBytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]),
    });
    expect(png.valid).toBe(true);
  });

  it("rejects disguised HTML/script files, SVG uploads, path traversal, and oversized files", () => {
    // Disguised HTML renamed to .pdf
    const fakePdf = validateMedicalDocumentUpload({
      fileName: "lab-report.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1024,
      headerBytes: new TextEncoder().encode("<script>alert(1)</script>"),
    });
    expect(fakePdf.valid).toBe(false);

    // SVG upload blocked
    const svg = validateMedicalDocumentUpload({
      fileName: "chart.svg",
      mimeType: "image/svg+xml",
      sizeBytes: 1024,
      headerBytes: new TextEncoder().encode("<svg></svg>"),
    });
    expect(svg.valid).toBe(false);

    // Path traversal blocked
    const traversal = validateMedicalDocumentUpload({
      fileName: "../../etc/passwd.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1024,
      headerBytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
    });
    expect(traversal.valid).toBe(false);

    // Oversized file blocked
    const oversized = validateMedicalDocumentUpload({
      fileName: "huge-mri.pdf",
      mimeType: "application/pdf",
      sizeBytes: MAX_MEDICAL_DOCUMENT_BYTES + 1,
      headerBytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
    });
    expect(oversized.valid).toBe(false);
  });
});

describe("Security Specification — Rate Limiting & Progressive Auth Delays", () => {
  beforeEach(() => {
    resetRateLimiterForTests();
  });

  it("throttles excessive requests and returns Retry-After headers", async () => {
    const first = await checkDistributedRateLimit({
      operation: "ai_companion",
      userId: "user-rl-test",
      customLimit: 2,
      customWindowMs: 60_000,
    });
    const second = await checkDistributedRateLimit({
      operation: "ai_companion",
      userId: "user-rl-test",
      customLimit: 2,
      customWindowMs: 60_000,
    });
    const third = await checkDistributedRateLimit({
      operation: "ai_companion",
      userId: "user-rl-test",
      customLimit: 2,
      customWindowMs: 60_000,
    });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);

    const headers = buildRateLimitHeaders(third);
    expect(Number(headers["Retry-After"])).toBeGreaterThanOrEqual(1);
    expect(headers["X-RateLimit-Remaining"]).toBe("0");
  });

  it("applies progressive auth delays capped at 15s without permanent lockout", () => {
    expect(computeProgressiveAuthDelayMs(1)).toBe(0);
    expect(computeProgressiveAuthDelayMs(2)).toBe(500);
    expect(computeProgressiveAuthDelayMs(4)).toBe(4000);
    expect(computeProgressiveAuthDelayMs(20)).toBe(15000);
  });
});

describe("Security Specification — Private Caching, CSRF Origin, Open Redirect & Log Redaction", () => {
  it("marks all clinical, portal, and private API routes as no-store while keeping discovery public", () => {
    expect(isSensitiveRoutePath("/patient")).toBe(true);
    expect(isSensitiveRoutePath("/doctor")).toBe(true);
    expect(isSensitiveRoutePath("/hospital")).toBe(true);
    expect(isSensitiveRoutePath("/admin")).toBe(true);
    expect(isSensitiveRoutePath("/api/patient/records")).toBe(true);
    expect(isSensitiveRoutePath("/api/ai/companion")).toBe(true);
    expect(isSensitiveRoutePath("/api/discovery")).toBe(false);
    expect(isSensitiveRoutePath("/")).toBe(false);
  });

  it("blocks cross-site Origin on mutating API calls while allowing same-host and signed webhooks", () => {
    expect(
      validateCsrfOrigin({
        method: "POST",
        pathname: "/api/patient/records",
        originHeader: "https://evil-attacker.example",
        hostHeader: "eleehia.com",
      }).valid
    ).toBe(false);

    expect(
      validateCsrfOrigin({
        method: "POST",
        pathname: "/api/patient/records",
        originHeader: "https://eleehia.com",
        hostHeader: "eleehia.com",
      }).valid
    ).toBe(true);

    expect(
      validateCsrfOrigin({
        method: "POST",
        pathname: "/api/payments/webhook",
        originHeader: "https://api.paystack.co",
        hostHeader: "eleehia.com",
      }).valid
    ).toBe(true);
  });

  it("blocks open-redirect URLs and redacts sensitive fields from security logs", () => {
    expect(isSafeInternalRedirect("/patient/records")).toBe(true);
    expect(isSafeInternalRedirect("//evil.com/phish")).toBe(false);
    expect(isSafeInternalRedirect("https://evil.com")).toBe(false);

    const sanitized = sanitizeSecurityMetadata({
      password: "SuperSecretPassword123",
      accessToken: "eyJhbGciOi...",
      clinical_note: "Patient has sensitive diagnosis",
      attemptedWorkspace: "admin",
    });

    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.accessToken).toBe("[REDACTED]");
    expect(sanitized.clinical_note).toBe("[REDACTED]");
    expect(sanitized.attemptedWorkspace).toBe("admin");
  });
});
