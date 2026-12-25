import { expect, openRecord, save, test, useFreshData } from "./fixtures";
import type { Page } from "@playwright/test";

useFreshData();

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });
const entries = (page: Page) => timeline(page).getByRole("listitem");

test("log a note with a follow-up on a contact", async ({ page }) => {
  await openRecord(page, "contacts", "Aisha Khan");
  await timeline(page).getByRole("button", { name: "Log activity" }).click();
  await expect(page.getByLabel("Type").locator("option:checked")).toHaveText("Note");
  await expect(page.getByLabel("When it happened")).toHaveValue("2026-12-23T14:00");
  await expect(page.getByLabel("Contact").locator("option:checked")).toHaveText("Aisha Khan");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a description.")).toBeVisible();
  await page.getByLabel("Description").fill("Prefers calls in the morning");
  await page.getByLabel("Follow up on").fill("2026-12-24");
  await save(page);

  await page.reload();
  await expect(entries(page).first()).toContainText("Prefers calls in the morning");
  await expect(entries(page).first()).toContainText("Follow-up · Due · Tomorrow");
  await entries(page).first().getByRole("button", { name: "Mark done" }).click();
  await expect(entries(page).first()).toContainText("Follow-up · Done · Tomorrow");
});

test("a call on a deal also shows on its main contact's timeline", async ({ page }) => {
  await openRecord(page, "deals", "Learning portal");
  await timeline(page).getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Type").selectOption("Call");
  await page.getByLabel("Description").fill("Agreed the price");
  await save(page);
  await expect(entries(page).first()).toContainText("Agreed the price");

  await page.getByRole("link", { name: "Tara Lin" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tara Lin" })).toBeVisible();
  await expect(entries(page).first()).toContainText("Agreed the price");
  await expect(entries(page).first().getByRole("link", { name: "Learning portal" })).toBeVisible();
});

test("a change of stage writes an entry that can't be edited", async ({ page }) => {
  await openRecord(page, "deals", "Clinic scheduling");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel(/^Stage( \*)?$/).selectOption("Qualified");
  await save(page);
  const entry = entries(page).filter({ hasText: "Moved from New to Qualified" });
  await expect(entry).toBeVisible();
  await expect(entry.getByRole("button")).toHaveCount(0);
});

test("edit and delete an activity", async ({ page }) => {
  await openRecord(page, "contacts", "Zoe Carter");
  const entry = entries(page).filter({ hasText: "Met at the trade fair" });
  await entry.getByRole("button", { name: "Edit activity" }).click();
  await page.getByLabel("Description").fill("Met at the spring trade fair");
  await page.getByLabel("When it happened").fill("2026-12-01T10:30");
  await save(page);
  const changed = entries(page).filter({ hasText: "Met at the spring trade fair" });
  await expect(changed.getByRole("time")).toHaveAttribute("title", "1 Dec 2026, 10:30");
  await changed.getByRole("button", { name: "Delete activity" }).click();
  await page.getByRole("alertdialog", { name: "Delete this call?" }).getByRole("button", { name: "Delete" }).click();
  await expect(changed).toHaveCount(0);
  await page.reload();
  await expect(entries(page).first()).toBeVisible();
  await expect(changed).toHaveCount(0);
});
