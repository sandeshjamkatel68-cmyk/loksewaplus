import { test, expect } from "@playwright/test";

// These run against the live site (see playwright.config.ts) — the
// point isn't "does the code work in a vacuum", it's "did the last
// deploy break something a real user would hit right now".

test("public pages return real content, not an error page", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: /Prepare for Loksewa/i })).toBeVisible();
});

test("public exams index loads without crashing", async ({ page }) => {
  const response = await page.goto("/exams");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: /Loksewa Exam Categories/i })).toBeVisible();
});

test("terms and privacy pages load", async ({ page }) => {
  for (const path of ["/terms", "/privacy"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
  }
});

test("a nonexistent URL renders the branded 404, not a blank/broken page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist-xyz");
  expect(response?.status()).toBe(404);
  await expect(page.getByText(/page not found/i)).toBeVisible();
});

test("sitemap and robots.txt are served", async ({ page, request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("Sitemap:");
});

// The one credential this suite needs — a real, low-privilege test
// account, not a throwaway signup on every run (this app rate-limits
// signups and a fresh account has no XP/history to exercise anyway).
// Set via env so it's never committed. Skips cleanly if unset instead
// of failing CI for a config problem.
const EMAIL = process.env.SMOKE_TEST_EMAIL;
const PASSWORD = process.env.SMOKE_TEST_PASSWORD;

test.describe("authenticated smoke path", () => {
  test.skip(!EMAIL || !PASSWORD, "SMOKE_TEST_EMAIL/SMOKE_TEST_PASSWORD not set");

  test("sign in reaches the dashboard, not an error or a stuck spinner", async ({ page }) => {
    await page.goto("/signin");
    await page.getByLabel(/email/i).fill(EMAIL!);
    await page.getByLabel(/password/i).fill(PASSWORD!);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(app\/dashboard|mfa)/, { timeout: 15000 });
    if (page.url().includes("/mfa")) {
      test.skip(true, "account has MFA enrolled — can't complete this path headlessly");
    }
    await expect(page.getByText(/Namaste/i)).toBeVisible();
  });

  test("exam browsing at least loads once signed in, even with no content published", async ({ page }) => {
    await page.goto("/signin");
    await page.getByLabel(/email/i).fill(EMAIL!);
    await page.getByLabel(/password/i).fill(PASSWORD!);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(app\/dashboard|mfa)/, { timeout: 15000 });
    test.skip(page.url().includes("/mfa"), "account has MFA enrolled");

    const response = await page.goto("/app/exams");
    expect(response?.status()).toBe(200);
    // Not asserting real question content here — there may genuinely be
    // none published right now. This just confirms the page itself
    // doesn't error, which a real quiz-taking test can build on once
    // there's actual content to click through.
  });
});
