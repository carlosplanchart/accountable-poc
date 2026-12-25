import { expect, test, useFreshData } from "./fixtures";

useFreshData();

test("the dashboard opens first, every section has records, and the fonts load with no internet", async ({ page }) => {
  const blocked: string[] = [];
  await page.route("**/*", (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname === "localhost") return route.continue();
    blocked.push(route.request().url());
    return route.abort();
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Good afternoon.");
  await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem")).toHaveCount(10);
  const rail = page.getByRole("navigation", { name: "Sections" });
  await expect(rail.getByRole("link")).toHaveText(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
  for (const name of ["Organizations", "Contacts", "Deals", "Pipeline"]) {
    await rail.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(rail.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    // Each table and the board have sample data.
    const records = name === "Pipeline" ? page.getByRole("button", { name: /expected/ }) : page.locator("tbody tr");
    await expect(records.nth(9)).toBeVisible();
  }
  const loaded = await page.evaluate(async () => {
    const fonts = ["16px 'Instrument Sans'", "16px 'Instrument Serif'", "16px 'JetBrains Mono'"];
    return Promise.all(fonts.map(async (font) => (await document.fonts.load(font)).length > 0));
  });
  expect(loaded).toEqual([true, true, true]);
  expect(blocked).toEqual([]);
});
