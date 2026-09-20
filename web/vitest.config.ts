import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Without an explicit include, Vitest's default glob also picks up
    // tests/smoke.spec.ts — a Playwright test (see playwright.config.ts),
    // whose test()/describe() shape isn't valid under Vitest and fails
    // the whole run. Unit tests live under src/**/__tests__ only.
    include: ["src/**/__tests__/**/*.test.ts"],
  },
});
