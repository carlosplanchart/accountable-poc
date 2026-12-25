import { expect, firstColumn, openRecord, row, save, test, useFreshData } from "./fixtures";

useFreshData();

test("add a lead, a qualified contact and a customer, and filter by status", async ({ page }) => {
  await page.goto("/contacts");
  const chip = (name: string) => page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name });
  await expect(chip("All")).toHaveText("All · 30");
  await expect(chip("Lead")).toHaveText("Lead · 11");
  for (const [name, status] of [
    ["Test Lead", "Lead"],
    ["Test Qualified", "Qualified"],
    ["Test Customer", "Customer"],
  ]) {
    await page.getByRole("button", { name: "Add contact" }).click();
    await expect(page.getByLabel("Status", { exact: true }).locator("option:checked")).toHaveText("Lead");
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Organization").selectOption("Atlas Freight");
    await page.getByLabel("Status", { exact: true }).selectOption(status);
    await save(page);
  }
  await page.reload();
  await expect(chip("All")).toHaveText("All · 33");
  await page.getByRole("searchbox").fill("test");
  for (const status of ["Lead", "Qualified", "Customer"]) {
    await chip(status).click();
    await expect(firstColumn(page)).toHaveText([`Test ${status}`]);
  }
  await chip("All").click();
  await expect(firstColumn(page)).toHaveText(["Test Customer", "Test Lead", "Test Qualified"]);
});

test("30 contacts are two pages, and a filter goes back to page 1", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText(/^26–\d+ of/)).toBeVisible();
  await page.getByRole("button", { name: /^Customer/ }).click();
  await expect(page.getByText(/^1–\d+ of/)).toBeVisible();
});

test("edit, with a message for a bad email", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Edit Amir Haddad" }).click();
  await page.getByLabel("Email").fill("amir@copperfield");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter an email address like name@example.com.")).toBeVisible();
  await page.getByLabel("Email").fill("amir@copperfield.example");
  await save(page);
  await page.reload();
  await expect(row(page, "Amir Haddad")).toContainText("amir@copperfield.example");
});

test("a deal keeps going when its main contact is deleted", async ({ page }) => {
  await openRecord(page, "contacts", "Jordan Shaw");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const confirm = page.getByRole("alertdialog", { name: "Delete Jordan Shaw?" });
  await expect(confirm).toContainText("2 deals will be kept with no main contact. This can't be undone.");
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await openRecord(page, "deals", "Fleet tracking pilot");
  await expect(page.getByRole("complementary")).toContainText("Main contactNone");
});

test("the page shows the organization, the deals and the timeline", async ({ page }) => {
  await openRecord(page, "contacts", "Oliver Brandt");
  await expect(page.getByRole("link", { name: "Crestline Finance" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Deals" }).getByRole("link")).toHaveText([
    "Treasury dashboard",
    "Treasury migration",
  ]);
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByText("Walked through the pricing tiers")).toBeVisible(); // on the contact
  await expect(timeline.getByText("Demo for the finance team")).toBeVisible(); // on the deal
  await expect(timeline.getByText("Moved from Proposal to Negotiation")).toBeVisible();
});
