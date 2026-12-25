import { execFileSync } from "node:child_process";
import { test as base, expect, type Page } from "@playwright/test";
import { slot, TODAY } from "./slots";

/** Loads the sample data again, as `npm run seed` does. */
export function seed(database: string) {
  execFileSync("uv", ["run", "python", "-m", "backend.seed", "--today", TODAY], {
    env: { ...process.env, ACCOUNTABLE_DB: database },
  });
}

/** Call this at the top of each spec file, so that it starts from the sample data. */
export const useFreshData = () =>
  test.beforeAll(({}, testInfo) => seed(slot(testInfo.parallelIndex).env.ACCOUNTABLE_DB));

export const test = base.extend<{ watchConsole: void }>({
  baseURL: ({}, use, testInfo) => use(slot(testInfo.parallelIndex).web),

  // Fixes the clock, and fails a test if the page logs an error.
  watchConsole: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
      page.on("pageerror", (error) => errors.push(String(error)));
      await page.clock.setFixedTime(new Date(`${TODAY}T14:00:00`));
      await use();
      expect(errors, "errors in the browser's console").toEqual([]);
    },
    { auto: true },
  ],
});

/** The row of a table that has this text. */
export const row = (page: Page, text: string) => page.getByRole("row").filter({ hasText: text });

/** The names in a table's first column, in order. */
export const firstColumn = (page: Page) => page.locator("tbody tr td:first-child");

/** Finds a record in its table, and opens its page. */
export async function openRecord(page: Page, section: "organizations" | "contacts" | "deals", name: string) {
  await page.goto(`/${section}`);
  await page.getByRole("searchbox").fill(name);
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

/** Presses Save, and waits until the form has closed. */
export async function save(page: Page) {
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

export { expect, TODAY };

export const column = (page: Page, stage: string) => page.getByRole("region", { name: stage, exact: true });
export const cards = (page: Page, stage: string) => column(page, stage).getByRole("button", { name: /expected/ });
export const cardNames = (page: Page, stage: string) => cards(page, stage).locator('[class*="_name_"]');

/**
 * Drags a card with real mouse movement, which dnd-kit needs. It's dropped with its
 * middle just above or below the middle of `beside`, or in the column's empty space.
 */
export async function dragCard(
  page: Page,
  name: string,
  to: { stage: string; beside?: string; place?: "above" | "below" },
) {
  const middle = async (locator: ReturnType<Page["locator"]>) => {
    const box = (await locator.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, ...{ height: box.height } };
  };
  const card = page.getByRole("button", { name }).filter({ hasText: "expected" });
  const from = await middle(card);
  const target = to.beside
    ? await middle(cards(page, to.stage).filter({ hasText: to.beside }))
    : { ...(await middle(column(page, to.stage))), height: 0 };
  const y = target.y + (to.place === "below" ? 1 : -1) * target.height * (to.place === "below" ? 0.7 : 0.3);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 4, { steps: 3 });
  await page.mouse.move(target.x, y, { steps: 15 });
  await page.mouse.move(target.x + 1, y, { steps: 2 });
}

/** Lets go of the card, and waits until the move is saved. */
export async function drop(page: Page) {
  const saved = page.waitForResponse((answer) => answer.url().includes("/move"), { timeout: 5000 });
  await page.mouse.up();
  expect((await saved).ok()).toBe(true);
}
