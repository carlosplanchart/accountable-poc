import type { Page } from "@playwright/test";
import type { Deal } from "../frontend/src/api/client";
import { dragCard, drop, expect, openRecord, save, test, useFreshData } from "./fixtures";

useFreshData();
test.use({ viewport: { width: 1440, height: 1300 } });

const panel = (page: Page, name: string) => page.getByRole("region", { name });
const figure = (page: Page, label: string | RegExp) =>
  page
    .locator("dl > div")
    .filter({ has: page.getByRole("term").filter({ hasText: label }) })
    .getByRole("definition");

test("the figures match the data", async ({ page, request, baseURL }) => {
  const deals: Deal[] = await (await request.get(`${baseURL}/api/deals?today=2026-12-23`)).json();
  const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
  const sum = (some: Deal[], key: "value" | "expected_revenue") => some.reduce((total, deal) => total + deal[key], 0);
  const open = deals.filter((d) => !["won", "lost"].includes(d.stage));
  const won = deals.filter((d) => d.stage === "won");

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Good afternoon. December is your best month of the last 12.",
  );
  await expect(page.getByText("Wednesday, 23 December 2026")).toBeVisible();
  const december = sum(
    won.filter((d) => d.close_date?.startsWith("2026-12")),
    "value",
  );
  await expect(figure(page, "Revenue won in December").first()).toHaveText(usd(december));
  await expect(figure(page, "Revenue won in December").last()).toHaveText("▲ 169% on November");
  await expect(figure(page, `Open pipeline · ${open.length} deals`)).toHaveAttribute("title", usd(sum(open, "value")));
  await expect(figure(page, "Expected revenue")).toHaveText(usd(sum(open, "expected_revenue")));
  await expect(figure(page, "Win rate")).toHaveText("67%");

  await expect(panel(page, "Revenue won by month")).toContainText(
    `${usd(sum(won, "value"))} won from January to December 2026`,
  );
  await expect(panel(page, "Sales funnel").getByRole("listitem").first()).toHaveText(
    `${usd(sum(open, "value") + sum(won, "value"))}${open.length + won.length} deals`,
  );
  const proposal = deals.filter((d) => d.stage === "proposal");
  await expect(
    panel(page, "Open pipeline by stage").getByRole("listitem").filter({ hasText: "Proposal" }),
  ).toContainText(`Proposal · ${proposal.length}${usd(sum(proposal, "value"))}`);
});

test("the charts are drawn", async ({ page }) => {
  await page.goto("/");
  await expect(panel(page, "Revenue won by month").locator(".recharts-area-curve")).toBeVisible();
  await expect(panel(page, "Revenue won by month").locator(".recharts-dot")).toHaveCount(12);
  await expect(panel(page, "Deals won and lost").locator(".recharts-bar-rectangle path")).toHaveCount(12); // 8 won, 4 lost
  await expect(panel(page, "Sales funnel").locator("svg path")).toHaveCount(5);
  await panel(page, "Revenue won by month").locator(".recharts-dot").nth(6).hover();
  await expect(page.getByText("July 2026")).toBeVisible();
  await expect(page.getByText("$118,000")).toBeVisible();
});

test("recent activity shows the ten newest, linked to their records", async ({ page }) => {
  await page.goto("/");
  const recent = panel(page, "Recent activity").getByRole("listitem");
  await expect(recent).toHaveCount(10);
  await recent.filter({ hasText: "Moved from Proposal to Negotiation" }).getByRole("link").first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Guest app rollout" })).toBeVisible();
});

test("a deal marked won changes revenue won and the win rate", async ({ page }) => {
  await page.goto("/");
  await expect(figure(page, "Win rate")).toHaveText("67%");
  await page.getByRole("link", { name: "Pipeline" }).click();
  // It closed on 10 December, so it counts in this month.
  await dragCard(page, "Booking engine", { stage: "Won" });
  await drop(page);
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(figure(page, "Revenue won in December").first()).toHaveText("$167,500");
  await expect(figure(page, "Win rate")).toHaveText("69%"); // 9 of 13
  await expect(panel(page, "Recent activity")).toContainText("Moved from Qualified to Won · Booking engine");
});

test("a new follow-up shows until it's done, and overdue ones are marked", async ({ page }) => {
  await openRecord(page, "contacts", "Zoe Carter");
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Description").fill("Send the price list");
  await page.getByLabel("Follow up on").fill("2026-12-24");
  await save(page);

  await page.goto("/");
  const followUps = panel(page, "Follow-ups");
  await expect(followUps).toContainText("4 overdue · 6 in the next 14 days");
  await expect(followUps.getByRole("listitem").filter({ hasText: "Overdue" })).toHaveCount(4);
  await expect(followUps.getByRole("listitem").first()).toContainText(
    "Send revised quoteRoute optimizationOverdue · 16 Dec",
  );
  const mine = followUps.getByRole("listitem").filter({ hasText: "Send the price list" });
  await expect(mine).toContainText("Zoe CarterTomorrow");
  await mine.getByRole("checkbox").click();
  await expect(mine).toHaveCount(0);
  await expect(followUps).toContainText("4 overdue · 5 in the next 14 days");
  await expect(page.getByText("Done: Send the price list")).toBeVisible();
  await page.reload();
  await expect(followUps).toContainText("5 in the next 14 days");
  await expect(mine).toHaveCount(0);
});

test("a deal can be added from the dashboard", async ({ page }) => {
  await page.goto("/");
  const label = page.getByRole("term").filter({ hasText: "Open pipeline" });
  const before = Number((await label.textContent())!.match(/\d+/)![0]);
  await page.getByRole("button", { name: "Add deal" }).click();
  await page.getByLabel("Name").fill("New idea");
  await page.getByLabel("Organization").selectOption("Atlas Freight");
  await page.getByLabel("Value (USD)").fill("7000");
  await save(page);
  await expect(label).toHaveText(`Open pipeline · ${before + 1} deals`);
});
