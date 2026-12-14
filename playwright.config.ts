import { defineConfig, devices } from "@playwright/test";
import os from "node:os";
import path from "node:path";

const port = 3210;
const dataDir = path.join(os.tmpdir(), `corpfolio-e2e-${process.pid}`);

/**
 * End-to-end tests run the production build in local mode against a
 * throwaway data folder, so they never touch .data/ or a real database.
 */
export default defineConfig({
  testDir: "e2e",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Local mode has one built-in account, so the owner journey runs once, on desktop.
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: /journey/ },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      CORPFOLIO_LOCAL_MODE: "1",
      CORPFOLIO_DATA_DIR: dataDir,
      // Captures and PDF import return fixed results: browser tests need no network or keys.
      CORPFOLIO_FAKE_SERVICES: "1",
      NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    },
  },
});
