import { describe, expect, it } from "vitest";
import {
  getAuthenticatedAuthPageRedirect,
  resolvePostAuthDestination,
} from "@/lib/security/auth-routing";
import { isSensitiveRoutePath } from "@/lib/security/http-protection";
import type { AuthenticatedActor } from "@/types/domain";

const activePatient: AuthenticatedActor = {
  userId: "user-p-1",
  email: "patient@example.com",
  fullName: "Amara Patient",
  roles: ["patient"],
  accountStatus: "active",
  organisations: [],
};

const activeDoctor: AuthenticatedActor = {
  userId: "user-d-1",
  email: "doctor@example.com",
  fullName: "Dr. Chidi",
  roles: ["patient", "healthcare_professional"],
  accountStatus: "active",
  organisations: [],
};

const suspendedPatient: AuthenticatedActor = {
  ...activePatient,
  accountStatus: "suspended",
};

describe("Authentication session persistence & safe redirect routing", () => {
  it("redirects already-signed-in users away from /login and /signup to their workspace", () => {
    expect(
      getAuthenticatedAuthPageRedirect({
        actor: activePatient,
        pathname: "/login",
      })
    ).toBe("/patient");

    expect(
      getAuthenticatedAuthPageRedirect({
        actor: activePatient,
        pathname: "/signup",
        next: "/patient/documents",
      })
    ).toBe("/patient/documents");
  });

  it("blocks open redirects and auth-loop ?next= targets", () => {
    expect(
      resolvePostAuthDestination({
        next: "https://evil.example/phish",
        roles: ["patient"],
      })
    ).toBe("/patient");

    expect(
      resolvePostAuthDestination({
        next: "//evil.example/steal",
        roles: ["patient"],
      })
    ).toBe("/patient");

    expect(
      resolvePostAuthDestination({
        next: "/login",
        roles: ["healthcare_professional"],
      })
    ).toBe("/doctor");
  });

  it("never traps suspended users in a redirect loop on /login", () => {
    expect(
      getAuthenticatedAuthPageRedirect({
        actor: suspendedPatient,
        pathname: "/login",
        status: "suspended",
      })
    ).toBeNull();
  });

  it("redirects verified doctors from /doctor/onboarding to /doctor while letting patients apply", () => {
    expect(
      getAuthenticatedAuthPageRedirect({
        actor: activeDoctor,
        pathname: "/doctor/onboarding",
      })
    ).toBe("/doctor");

    expect(
      getAuthenticatedAuthPageRedirect({
        actor: activePatient,
        pathname: "/doctor/onboarding",
      })
    ).toBeNull();
  });

  it("marks /auth, /forgot-password, and /reset-password as private no-store routes", () => {
    expect(isSensitiveRoutePath("/auth/callback")).toBe(true);
    expect(isSensitiveRoutePath("/forgot-password")).toBe(true);
    expect(isSensitiveRoutePath("/reset-password")).toBe(true);
    expect(isSensitiveRoutePath("/api/auth/session")).toBe(true);
  });
});
