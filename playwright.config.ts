import { defineConfig } from "@playwright/test";
import { slot, TODAY, WORKERS } from "./e2e/slots";

// Playwright starts its web servers one after the other, so one command starts them
// all together, and e2e/ready.ts waits until every one of them answers.
const servers = Array.from({ length: WORKERS }, (_, index) => slot(index).env).flatMap((env) => {
  const set = Object.entries(env)
    .map(([name, value]) => `${name}=${value}`)
    .join(" ");
  return [
    `cross-env ${set} uv run python -m backend.seed --today ${TODAY} && cross-env ${set} uv run uvicorn backend.main:app --port ${env.API_PORT} --log-level warning`,
    `cross-env ${set} npm -w frontend run dev`,
  ];
});

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/ready.ts",
  // Spec files run side by side. Each worker has an app and a database of its own,
  // on its own ports, so they don't disturb each other, your data or your running app.
  workers: WORKERS,
  fullyParallel: false,
  timeout: process.env.CI ? 120_000 : 30_000, // GitHub's runner is slower
  // The CI workflow doesn't run these tests. If they run on CI, they also write an HTML report.
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    // Playwright gives each worker its number before the worker reads this file.
    baseURL: slot(Number(process.env.TEST_PARALLEL_INDEX ?? 0)).web,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    // A trace of every test makes the suite much slower. To get one: npx playwright test --trace on
    trace: "off",
  },
  webServer: {
    command: `concurrently --kill-others-on-fail ${servers.map((command) => `"${command}"`).join(" ")}`,
    url: slot(0).web,
    reuseExistingServer: false,
  },
});
