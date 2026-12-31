import type { Locator, Page } from "@playwright/test";
import { expect, openRecord, test, useFreshData } from "./fixtures";

useFreshData();

const DARK_PAGE = "rgb(4, 35, 46)";
const LIGHT_PAGE = "rgb(240, 244, 245)";
const BLACK = "rgb(0, 0, 0)";
const MIDNIGHT = "rgb(7, 59, 76)";
const SEA_MIST = "rgb(205, 216, 219)";

const toggle = (page: Page) => page.getByRole("button", { name: "Dark mode" });
const expectBackground = (locator: Locator, color: string) => expect(locator).toHaveCSS("background-color", color);
const expectPage = (page: Page, color: string) => expectBackground(page.locator("body"), color);

async function openInDark(page: Page, path: string) {
  await page.goto(path);
  await toggle(page).click();
  await expectPage(page, DARK_PAGE);
}

test.describe("on a computer set to dark", () => {
  test.use({ colorScheme: "dark" });

  test("the app opens in light mode", async ({ page }) => {
    await page.goto("/");
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
    await expectPage(page, LIGHT_PAGE);
  });
});

test("the choice is remembered after a reload, and in every section", async ({ page }) => {
  await openInDark(page, "/");
  await page.reload();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await expectPage(page, DARK_PAGE);
  for (const name of ["Organizations", "Contacts", "Deals", "Pipeline"]) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expectPage(page, DARK_PAGE);
  }

  await toggle(page).click();
  await expectPage(page, LIGHT_PAGE);
  await page.reload();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await expectPage(page, LIGHT_PAGE);
});

test("the toggle is on a record page, and where there's no page", async ({ page }) => {
  await openRecord(page, "deals", "Booking engine");
  await toggle(page).click();
  await expectPage(page, DARK_PAGE);
  await page.goto("/nothing-here");
  await expect(page.getByText("There's nothing at this address")).toBeVisible();
  await toggle(page).click();
  await expectPage(page, LIGHT_PAGE);
});

test("the toggle stays in view while the page scrolls", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await page.mouse.move(700, 500);
  await page.mouse.wheel(0, 2000);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(toggle(page)).toBeInViewport({ ratio: 1 });
});

test("switching keeps a search", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("searchbox").fill("Atlas");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await toggle(page).click();
  await expectPage(page, DARK_PAGE);
  await expect(page.getByRole("searchbox")).toHaveValue("Atlas");
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("a remembered dark page is dark before the app has loaded", async ({ page }) => {
  await openInDark(page, "/");
  let letAppLoad = () => {};
  const held = new Promise<void>((resolve) => (letAppLoad = resolve));
  await page.route("**/src/main.tsx*", async (route) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await expectPage(page, DARK_PAGE);
  await expect(toggle(page)).toHaveCount(0);
  letAppLoad();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
});

test("forms, dialogs, messages and chart tooltips are dark", async ({ page }) => {
  await openInDark(page, "/");
  await page.getByRole("region", { name: "Revenue won by month" }).locator(".recharts-dot").nth(6).hover();
  await expectBackground(page.getByText("July 2026").locator(".."), MIDNIGHT);

  await page.getByRole("link", { name: "Organizations" }).click();
  const atlas = page.getByRole("row").filter({ hasText: "Atlas Freight" });
  await atlas.getByRole("button", { name: /Delete/ }).click();
  const deleteDialog = page.getByRole("alertdialog");
  await expectBackground(deleteDialog, BLACK);
  await expect(deleteDialog).toHaveCSS("color", SEA_MIST);
  await deleteDialog.getByRole("button", { name: "Cancel" }).click();

  await atlas.getByRole("button", { name: /Edit/ }).click();
  const form = page.getByRole("dialog");
  await expectBackground(form, BLACK);
  await expectBackground(form.getByLabel("Industry"), DARK_PAGE);
  // The parts the browser draws, such as date pickers
  await expect(form).toHaveCSS("color-scheme", "dark");
  await form.getByRole("button", { name: "Save" }).click();
  await expectBackground(page.getByRole("listitem").filter({ hasText: "Changes saved" }), MIDNIGHT);
});
