/**
 * Eleehia End-to-End Smoke Suite (Playwright)
 * Run with: npx playwright test
 * Requires dev/staging server running at BASE_URL (default http://localhost:3000).
 */
import { test, expect } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

test.describe("Eleehia Unified Healthcare Platform E2E", () => {
  test("Landing page renders tagline and workspace links", async ({ page }) => {
    await page.goto(BASE_URL);
    await expect(
      page.getByRole("heading", { name: /Access and understand your health/i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Find Verified Hospitals/i })).toBeVisible();
  });

  test("Verified Care Discovery filters Nigerian providers", async ({ page }) => {
    await page.goto(`${BASE_URL}/discover`);
    await expect(page.getByText(/Lagoon Crest Specialist Hospital/i)).toBeVisible();
    await expect(page.getByText(/Dr. Chidi Nwosu/i)).toBeVisible();
  });

  test("Patient Workspace and Eleehia AI Companion red-flag screening", async ({
    page,
  }) => {
    await page.goto(`${BASE_URL}/patient/ai-companion`);
    await page
      .getByPlaceholder(/Describe your question/i)
      .fill("I have sudden crushing chest pain and difficulty breathing");
    await page.getByRole("button", { name: /Analyse/i }).click();
    await expect(
      page.getByText(/Urgent Medical Attention Recommended/i)
    ).toBeVisible();
    await expect(page.getByText(/112/i)).toBeVisible();
  });

  test("All 6 role workspaces load cleanly", async ({ page }) => {
    for (const path of [
      "/patient",
      "/professional",
      "/hospital",
      "/laboratory",
      "/pharmacy",
      "/admin",
    ]) {
      const response = await page.goto(`${BASE_URL}${path}`);
      expect(response?.status()).toBe(200);
    }
  });
});
