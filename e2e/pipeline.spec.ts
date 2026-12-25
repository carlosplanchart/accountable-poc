import type { Page } from "@playwright/test";
import {
  cardNames,
  cards,
  column,
  dragCard,
  drop,
  expect,
  openRecord,
  row,
  save,
  test,
  useFreshData,
} from "./fixtures";

useFreshData();
// Tall enough to show every card, so that the mouse can reach them all.
test.use({ viewport: { width: 1440, height: 1300 } });

const total = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

/** The names in a column now. */
async function names(page: Page, stage: string) {
  await expect(cards(page, stage).first()).toBeVisible();
  return cardNames(page, stage).allTextContents();
}

test("drag to another column: the stage, the probability and the totals change", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(total(page, "Open pipeline")).toContainText("18 deals");
  await expect(total(page, "Open pipeline")).toContainText("$1,046,000");
  await expect(total(page, "New totals")).toContainText("6");
  await expect(total(page, "New totals")).toContainText("$105.5k · $10.6k expected");
  const before = await names(page, "Proposal");

  // The server's answer is held back, to see that the figures don't wait for it.
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/move*", async (route) => {
    await held;
    await route.continue();
  });
  await dragCard(page, "Analytics add-on", { stage: "Proposal", beside: before[1], place: "above" });
  await expect(total(page, "New totals")).toContainText("$105.5k"); // not until it's dropped
  await page.mouse.up();
  await expect(total(page, "New totals")).toContainText("$93.5k · $9.4k expected");
  await expect(total(page, "Proposal totals")).toContainText("5");
  await expect(total(page, "Expected revenue")).not.toContainText("$0");
  const card = cards(page, "Proposal").filter({ hasText: "Analytics add-on" });
  await expect(card).toContainText("50% · $6,000 expected");
  const saved = page.waitForResponse(/\/move/);
  answer();
  await saved;

  const after = [before[0], "Analytics add-on", ...before.slice(1)];
  await expect(cardNames(page, "Proposal")).toHaveText(after);
  await page.reload();
  await expect(cardNames(page, "Proposal")).toHaveText(after);
  await page.goto("/deals");
  await page.getByRole("searchbox").fill("Analytics add-on");
  await expect(row(page, "Analytics add-on")).toContainText("Proposal$12,00050%$6,000");
  await openRecord(page, "deals", "Analytics add-on");
  await expect(page.getByText("Moved from New to Proposal")).toBeVisible();
});

test("drag within a column, to the top and to the bottom, and it stays there", async ({ page }) => {
  await page.goto("/pipeline");
  const [first, second, ...rest] = await names(page, "Negotiation");
  const last = rest.at(-1)!;
  await dragCard(page, last, { stage: "Negotiation", beside: first, place: "above" });
  await drop(page);
  await expect(cardNames(page, "Negotiation")).toHaveText([last, first, second]);
  await page.reload();
  await expect(cardNames(page, "Negotiation")).toHaveText([last, first, second]);
  await dragCard(page, last, { stage: "Negotiation", beside: second, place: "below" });
  await drop(page);
  await expect(cardNames(page, "Negotiation")).toHaveText([first, second, last]);
  await page.reload();
  await expect(cardNames(page, "Negotiation")).toHaveText([first, second, last]);
});

test("drop at the very top, at the very bottom, and in an empty column", async ({ page, request, baseURL }) => {
  await page.goto("/pipeline");
  const qualified = await names(page, "Qualified");
  await dragCard(page, "Reporting starter", { stage: "Qualified", beside: qualified[0], place: "above" });
  await drop(page);
  await expect(cardNames(page, "Qualified")).toHaveText(["Reporting starter", ...qualified]);
  await dragCard(page, "POS upgrade", { stage: "Qualified", beside: qualified.at(-1), place: "below" });
  await drop(page);
  await expect(cardNames(page, "Qualified")).toHaveText(["Reporting starter", ...qualified, "POS upgrade"]);

  for (const deal of await (await request.get(`${baseURL}/api/deals`)).json()) {
    if (deal.stage === "lost") await request.delete(`${baseURL}/api/deals/${deal.id}`);
  }
  await page.reload();
  await expect(cards(page, "Won").first()).toBeVisible();
  await expect(cards(page, "Lost")).toHaveCount(0);
  await dragCard(page, "Reporting starter", { stage: "Lost" });
  await drop(page);
  await page.reload();
  await expect(cardNames(page, "Lost")).toHaveText(["Reporting starter"]);
  await expect(cards(page, "Lost")).toContainText("0% · $0 expected");
});

test("escape puts a dragged card back, and a click opens the deal", async ({ page }) => {
  await page.goto("/pipeline");
  const before = await names(page, "New");
  await dragCard(page, before[0], { stage: "Won" });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(cardNames(page, "New")).toHaveText(before);
  await cards(page, "New").filter({ hasText: before[0] }).click();
  await expect(page.getByRole("heading", { level: 1, name: before[0] })).toBeVisible();
});

test("the keyboard moves a card within a column and to another", async ({ page }) => {
  await page.goto("/pipeline");
  const before = await names(page, "Qualified");
  const saved = () => page.waitForResponse(/\/move/);
  const card = cards(page, "Qualified").filter({ hasText: before[0] });
  await card.focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(200); // dnd-kit measures the board before it takes arrow keys
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  let done = saved();
  await page.keyboard.press("Space");
  await done;
  await expect(cardNames(page, "Qualified")).toHaveText([before[1], before[0], ...before.slice(2)]);

  await card.focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(200);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(200);
  done = saved();
  await page.keyboard.press("Space");
  await done;
  await expect(cards(page, "Proposal").filter({ hasText: before[0] })).toBeVisible();
  await page.reload();
  await expect(cards(page, "Proposal").filter({ hasText: before[0] })).toBeVisible();
});

test("a deal added in a column starts at that stage, at the bottom", async ({ page }) => {
  await page.goto("/pipeline");
  const before = await names(page, "Proposal");
  await column(page, "Proposal").getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByLabel(/^Stage( \*)?$/).locator("option:checked")).toHaveText("Proposal");
  await expect(page.getByLabel("Probability of close (%)")).toHaveValue("50");
  await page.getByLabel("Name").fill("Tracking pilot two");
  await page.getByLabel("Organization").selectOption("Atlas Freight");
  await page.getByLabel("Value (USD)").fill("20000");
  await save(page);
  await expect(cardNames(page, "Proposal")).toHaveText([...before, "Tracking pilot two"]);
});

test("late cards stand out, and the filters leave the totals alone", async ({ page }) => {
  await page.goto("/pipeline");
  const all = page.getByRole("button", { name: /expected/ });
  await expect(all.first()).toBeVisible();
  const late = all.filter({ has: page.getByText("Late", { exact: true }) });
  await expect(late).toHaveCount(3);
  const figures = await page.getByRole("group", { name: /totals|pipeline|revenue/i }).allTextContents();

  await page.getByRole("button", { name: "Late only · 3" }).click();
  await expect(all).toHaveCount(3);
  await page.getByRole("button", { name: "Closing this month" }).click();
  await expect(all).toHaveCount(3); // the late ones are the only open deals due in December
  expect(await page.getByRole("group", { name: /totals|pipeline|revenue/i }).allTextContents()).toEqual(figures);

  await dragCard(page, "Booking engine", { stage: "Negotiation" });
  await drop(page);
  await page.getByRole("button", { name: "All deals" }).click();
  await expect(cards(page, "Negotiation").filter({ hasText: "Booking engine" })).toContainText("75%");
});
