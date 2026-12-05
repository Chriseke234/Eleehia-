/**
 * Eleehia Playwright E2E Security Verification Suite (Security Spec Section 16).
 *
 * Run against a running Eleehia instance:
 *   npx playwright test tests/e2e/security-isolation.spec.ts
 *
 * Verifies:
 * 1. Unauthenticated requests to /patient, /doctor, /hospital, /admin are redirected.
 * 2. Protected API endpoints return 401 with `Cache-Control: private, no-store`.
 * 3. Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options) are present.
 * 4. /admin/login exposes zero public registration flow.
 * 5. Cross-site POST Origin to /api/patient/records is rejected with 403 (CSRF protection).
 */

import { test, expect } from "@playwright/test";

test.describe("Eleehia E2E Security Controls", () => {
  test("redirects unauthenticated visitors away from all protected portals", async ({
    page,
  }) => {
    await page.goto("/patient");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/doctor");
    await expect(page).toHaveURL(/\/doctor\/onboarding/);

    await page.goto("/hospital");
    await expect(page).toHaveURL(/\/hospital\/onboarding/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("admin login page has no public registration form", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByText(/Public registration is disabled/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /create account|sign up/i })).toHaveCount(0);
  });

  test("emits strict security headers and private no-store caching on protected APIs", async ({
    request,
  }) => {
    const homeRes = await request.get("/");
    expect(homeRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(homeRes.headers()["x-frame-options"]).toBe("DENY");
    expect(homeRes.headers()["strict-transport-security"]).toContain("max-age=");
    expect(homeRes.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");

    const apiRes = await request.get("/api/patient/records");
    expect(apiRes.status()).toBe(401);
    expect(apiRes.headers()["cache-control"]).toContain("no-store");
    expect(apiRes.headers()["cache-control"]).toContain("private");
  });

  test("rejects cross-site Origin on mutating API routes (CSRF)", async ({
    request,
  }) => {
    const csrfRes = await request.post("/api/patient/records", {
      headers: {
        Origin: "https://untrusted-site.example",
        "Content-Type": "application/json",
      },
      data: { category: "allergy", title: "Test", summary: "Test" },
    });
    expect(csrfRes.status()).toBe(403);
  });
});
