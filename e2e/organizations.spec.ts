import { expect, firstColumn, openRecord, row, save, test, useFreshData } from "./fixtures";

useFreshData();

test("add, search, edit and delete, and it's all still there after a reload", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  const dialog = page.getByRole("dialog", { name: "Add organization" });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByText("Enter a name.")).toBeVisible();
  await dialog.getByLabel("Name").fill("Acme Ltd");
  await dialog.getByLabel("Website").fill("acme.example");
  await dialog.getByLabel("Industry").fill("Robotics");
  await save(page);

  await page.reload();
  await page.getByRole("searchbox").fill("ROBOT");
  await expect(firstColumn(page)).toHaveText(["Acme Ltd"]);
  await expect(page.getByRole("link", { name: "acme.example" })).toHaveAttribute("href", "https://acme.example");
  await expect(page.getByRole("link", { name: "acme.example" })).toHaveAttribute("target", "_blank");

  await page.getByRole("button", { name: "Edit Acme Ltd" }).click();
  await page.getByLabel("Name").fill("Acme Group");
  await save(page);
  await page.reload();
  await page.getByRole("searchbox").fill("acme");
  await expect(firstColumn(page)).toHaveText(["Acme Group"]);

  await page.getByRole("button", { name: "Delete Acme Group" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Delete Acme Group?" });
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(row(page, "Acme Group")).toBeVisible();
  await page.getByRole("button", { name: "Delete Acme Group" }).click();
  await expect(confirm).toContainText("This can't be undone.");
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText('No organizations match "acme"')).toBeVisible();
});

test("escape closes the form without saving", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Edit Atlas Freight" }).click();
  await page.getByLabel("Name").fill("Changed");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row(page, "Atlas Freight")).toBeVisible();
});

test("headings sort", async ({ page }) => {
  await page.goto("/organizations");
  await expect(firstColumn(page).first()).toHaveText("Atlas Freight");
  await page.getByRole("button", { name: "Name" }).click();
  await expect(firstColumn(page).first()).toHaveText("Westbrook College");
  await page.getByRole("button", { name: "Open value" }).click();
  await page.getByRole("button", { name: "Open value" }).click();
  await expect(firstColumn(page).first()).toHaveText("Ironvale Manufacturing");
});

test("25 rows to a page", async ({ page, request, baseURL }) => {
  for (let i = 1; i <= 20; i++) {
    await request.post(`${baseURL}/api/organizations`, { data: { name: `Zebra ${String(i).padStart(2, "0")}` } });
  }
  await page.goto("/organizations");
  await expect(page.getByText("1–25 of 32")).toBeVisible();
  await expect(firstColumn(page)).toHaveCount(25);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("26–32 of 32")).toBeVisible();
  await expect(firstColumn(page)).toHaveCount(7);
  await page.getByRole("searchbox").fill("zebra");
  await expect(page.getByText("1–20 of 20")).toBeVisible();
});

test("the page shows contacts and deals, and adds to them", async ({ page }) => {
  await openRecord(page, "organizations", "Westbrook College");
  const contacts = page.getByRole("region", { name: "Contacts" });
  const deals = page.getByRole("region", { name: "Deals" });
  await expect(contacts.getByRole("link", { name: "Tara Lin" })).toBeVisible();
  await expect(deals.getByRole("row").filter({ hasText: "Campus Wi-Fi survey" })).toContainText("Late");
  await expect(page.getByText("$40,500")).toBeVisible(); // open: 9,500 + 31,000

  await contacts.getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByLabel("Organization").locator("option:checked")).toHaveText("Westbrook College");
  await page.getByLabel("Name").fill("Ann Gray");
  await save(page);
  await expect(contacts.getByRole("link", { name: "Ann Gray" })).toBeVisible();

  await deals.getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByLabel("Organization").locator("option:checked")).toHaveText("Westbrook College");
  await page.getByLabel("Name").fill("Library kiosks");
  await page.getByLabel("Value (USD)").fill("9,500");
  await page.getByLabel("Main contact").selectOption("Ann Gray");
  await save(page);
  await expect(page.getByText("$50,000")).toBeVisible();

  await contacts.getByRole("link", { name: "Ann Gray" }).click();
  await expect(page.getByRole("link", { name: "Library kiosks" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Westbrook College" })).toBeVisible();
});

test("deleting says what goes with it, and then it's gone", async ({ page }) => {
  await openRecord(page, "organizations", "Lumen Software");
  await page.getByRole("button", { name: "Delete" }).click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toContainText(
    /This also deletes 3 contacts, 3 deals and \d+ activities\. This can't be undone\./,
  );
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/organizations$/);
  await expect(row(page, "Atlas Freight")).toBeVisible();
  await expect(row(page, "Lumen Software")).toHaveCount(0);
  await page.goto("/contacts");
  await page.getByRole("searchbox").fill("Lumen");
  await expect(page.getByText('No contacts match "Lumen"')).toBeVisible();
  await page.goto("/deals");
  await page.getByRole("searchbox").fill("Lumen");
  await expect(page.getByText('No deals match "Lumen"')).toBeVisible();
});
