import { expect, openRecord, row, save, test, useFreshData } from "./fixtures";

useFreshData();

test("add a deal: only the organization's contacts can be picked", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByLabel(/^Stage( \*)?$/).locator("option:checked")).toHaveText("New");
  await expect(page.getByLabel("Probability of close (%)")).toHaveValue("10");
  await expect(page.getByLabel("Close date")).toHaveValue("");
  await page.getByRole("button", { name: "Save" }).click();
  for (const message of ["Enter a name.", "Choose an organization.", "Enter a value."]) {
    await expect(page.getByText(message)).toBeVisible();
  }
  await page.getByLabel("Name").fill("Delivery portal");
  await page.getByLabel("Organization").selectOption("Atlas Freight");
  const contact = page.getByLabel("Main contact");
  await expect(contact.locator("option")).toHaveText(["No contact", "Ingrid Olsen", "Leo Fischer"]);
  await contact.selectOption("Leo Fischer");
  await page.getByLabel("Organization").selectOption("Harbor Health");
  await expect(contact.locator("option:checked")).toHaveText("No contact");
  await contact.selectOption("Grace Lee");
  await page.getByLabel("Value (USD)").fill("$12,500.50");
  await page.getByLabel("Close date").fill("2027-03-01");
  await save(page);

  await page.reload();
  await page.getByRole("searchbox").fill("delivery");
  await expect(row(page, "Delivery portal")).toContainText(
    ["Harbor Health", "Grace Lee", "New", "$12,501", "10%", "$1,250", "1 Mar 2027"].join(""),
  );
});

test("the probability follows the stage, unless it's typed in", async ({ page }) => {
  await openRecord(page, "deals", "Patient portal");
  await expect(page.getByText("$42,000")).toBeVisible();
  const probability = page.getByLabel("Probability of close (%)");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(probability).toHaveValue("50");
  await page.getByLabel(/^Stage( \*)?$/).selectOption("Negotiation");
  await expect(probability).toHaveValue("75");
  await save(page);
  await expect(page.getByText("$63,000")).toBeVisible();
  await expect(page.getByText("Moved from Proposal to Negotiation")).toBeVisible();

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await probability.fill("60");
  await save(page);
  await page.reload();
  await expect(page.getByText("60%")).toBeVisible();
});

test("late deals stand out in the table", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Close date" }).click();
  const late = page.getByRole("row").filter({ has: page.getByText("Late", { exact: true }) });
  await expect(late).toHaveCount(3);
  await expect(row(page, "Booking engine")).toContainText("10 Dec 2026Late");
  await openRecord(page, "deals", "Booking engine");
  await expect(page.getByRole("complementary").getByText("Late", { exact: true })).toBeVisible();
});

test("deleting a deal deletes its activities", async ({ page, request, baseURL }) => {
  await openRecord(page, "deals", "ERP integration");
  const id = page.url().split("/").at(-1);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const confirm = page.getByRole("alertdialog", { name: "Delete ERP integration?" });
  await expect(confirm).toContainText(
    "This also deletes 4 activities, including stage changes. This can't be undone.",
  );
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  expect((await request.get(`${baseURL}/api/deals/${id}/timeline`)).status()).toBe(404);
  await openRecord(page, "contacts", "Dev Patel"); // its main contact
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByText("Chase signed NDA")).toBeVisible();
  await expect(timeline.getByText("Sent the revised proposal")).toHaveCount(0);
});
