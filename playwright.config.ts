import { defineConfig } from "@playwright/test";
import { featureFlags } from "./src/config/feature-flags";
import { ACCESS_STATE } from "./tests/global-setup";

export default defineConfig({
  testDir: "./tests",
  // The other suites walk through the original Aurelia / North Studio workspace.
  testMatch: featureFlags.cosnovaPresentation
    ? [
        "access-gate.spec.ts",
        "campaign-feedback.spec.ts",
        "cosnova.spec.ts",
        "creator-captions.spec.ts",
        "creator-club.spec.ts",
        "creator-enrichment.spec.ts",
        "creator-lookup-details.spec.ts",
        "creator-matching.spec.ts",
        "creator-profile.spec.ts",
        "fee-suggestion.spec.ts",
      ]
    : /^(?!.*cosnova).*\.spec\.ts$/,
  globalSetup: "./tests/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  expect: { timeout: 12000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000",
    storageState: ACCESS_STATE,
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --port 3000",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    // Tests mock full profiles; the server they start can never spend credits.
    env: { DASHBOARD_CLUB_API_KEY: "" },
    timeout: 60000,
  },
});
