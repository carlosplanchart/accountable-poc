import { execSync, spawn, spawnSync, type ChildProcess } from "node:child_process";
import { cardNames, dragCard, drop, expect, row, save, seed, test } from "./fixtures";

// This spec stops and starts its backend, so it runs one of its own, with its own database.
const PORT = "8030";
const DATABASE = "data/test-restart.db";
const env = { ...process.env, ACCOUNTABLE_DB: DATABASE };
let backend: ChildProcess;

async function start() {
  const windows = process.platform === "win32";
  backend = spawn("uv", ["run", "uvicorn", "backend.main:app", "--port", PORT, "--log-level", "warning"], {
    env,
    detached: !windows, // a process group of its own, so that stop() ends all of it
  });
  const answers = () =>
    fetch(`http://127.0.0.1:${PORT}/api/health`).then(
      (answer) => answer.ok,
      () => false,
    );
  await expect.poll(answers, { timeout: 20_000 }).toBe(true);
}

async function stop() {
  const ended = new Promise((resolve) => backend.once("exit", resolve));
  // On Windows a child can end before its turn, which taskkill reports as an error. The wait below is the check.
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(backend.pid), "/T", "/F"]);
  else process.kill(-backend.pid!);
  await ended;
}

test.beforeAll(async () => {
  seed(DATABASE);
  await start();
});
test.afterAll(stop);

test("changes are still there after a restart, and npm run seed brings back the sample data", async ({ page }) => {
  await page.route(
    (url) => url.pathname.startsWith("/api/"),
    (route) => {
      const url = new URL(route.request().url());
      url.host = `127.0.0.1:${PORT}`;
      return route.continue({ url: url.href });
    },
  );
  await page.setViewportSize({ width: 1440, height: 1300 });

  await page.goto("/organizations");
  await page.getByRole("button", { name: "Edit Atlas Freight" }).click();
  await page.getByLabel("Name").fill("Atlas Group");
  await save(page);
  await page.getByRole("button", { name: "Delete Juniper Analytics" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(row(page, "Juniper Analytics")).toHaveCount(0);
  await page.goto("/pipeline");
  await dragCard(page, "Learning portal", { stage: "Negotiation", beside: "Treasury dashboard", place: "above" });
  await drop(page);
  const order = await cardNames(page, "Negotiation").allTextContents();
  expect(order[0]).toBe("Learning portal");

  await stop();
  await start();
  await page.goto("/pipeline");
  await expect(cardNames(page, "Negotiation")).toHaveText(order);
  await page.goto("/organizations");
  await expect(row(page, "Atlas Group")).toBeVisible();
  await expect(row(page, "Juniper Analytics")).toHaveCount(0);

  execSync("npm run seed", { env });
  await page.reload();
  await expect(row(page, "Atlas Freight")).toBeVisible();
  await expect(row(page, "Juniper Analytics")).toBeVisible();
});
