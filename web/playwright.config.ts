import { defineConfig, devices } from "@playwright/test";

// Smoke tests run against the live production site by default — this
// app has no local test database/seed data, and the real risk is
// "did the last deploy break sign-in for actual users", not
// "does a fresh checkout pass in isolation". Override with
// PLAYWRIGHT_BASE_URL to point at a preview deployment instead.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://www.loksewaplus.com";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
