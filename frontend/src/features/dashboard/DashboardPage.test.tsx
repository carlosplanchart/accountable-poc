import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { DashboardData } from "../../api/client";
import { AppRoutes } from "../../routes";
import { makeActivity } from "../../test/records";
import { mockApi, renderApp } from "../../test/render";

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  month: `2026-${String(i + 1).padStart(2, "0")}`,
  won_count: 1,
  won_revenue: 1000,
  lost_count: 0,
}));
const OVERDUE = makeActivity({ follow_up_date: "2026-12-01", follow_up_state: "overdue" });
const DASHBOARD: DashboardData = {
  greeting: { text: "1 follow-up is overdue.", highlight: "1 follow-up" },
  figures: {
    won_this_month: 1000,
    won_last_month: 1250,
    won_change_percent: -20,
    won_12_months: 12000,
    open_value: 1_250_000,
    open_count: 2,
    expected_revenue: 24000,
    win_rate: 67,
  },
  monthly: MONTHS,
  funnel: [
    { stage: "new", count: 3, value: 60000 },
    { stage: "won", count: 1, value: 12000 },
  ],
  pipeline_by_stage: [{ stage: "proposal", count: 2, value: 48000 }],
  follow_ups: { overdue: [OVERDUE], upcoming: [] },
  recent: [
    makeActivity({
      id: 101,
      type: "stage_change",
      deal_id: 5,
      deal_name: "Renewal",
      description: "Moved from New to Won",
    }),
  ],
};
const region = (name: string) => screen.findByRole("region", { name });

function open(changes: Partial<DashboardData> = {}, answers: Record<string, unknown> = {}) {
  const sent = mockApi({ "/dashboard": { ...DASHBOARD, ...changes }, ...answers });
  renderApp(<AppRoutes />);
  return sent;
}

test("shows the key figures, the funnel and the open pipeline", async () => {
  open();
  expect(await screen.findByText("▼ 20% on November")).toBeInTheDocument();
  expect(screen.getByText("67%")).toBeInTheDocument();
  expect(screen.getByTitle("$1,250,000")).toHaveTextContent("$1.25M");
  expect(await region("Sales funnel")).toHaveTextContent("$60,000");
  expect(await region("Open pipeline by stage")).toHaveTextContent("Proposal · 2$48,000");
});

test("says so when there is nothing to compare or show", async () => {
  open({
    figures: { ...DASHBOARD.figures, won_change_percent: null, win_rate: null },
    follow_ups: { overdue: [], upcoming: [] },
    recent: [],
  });
  expect(await screen.findByText("Nothing won in November")).toBeInTheDocument();
  expect(screen.getByText("Nothing to follow up on")).toBeInTheDocument();
  expect(screen.getByText("Nothing has happened yet")).toBeInTheDocument();
});

test("recent activity links to the deal it's about", async () => {
  open();
  const recent = await region("Recent activity");
  expect(within(recent).getByRole("link", { name: "Renewal" })).toHaveAttribute("href", "/deals/5");
});

test("ticking a follow-up saves it and takes it off the list", async () => {
  const sent = open({}, { "/activities/100/done": {} });
  await userEvent.click(await screen.findByRole("checkbox", { name: "Done: Asked for a quote" }));
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  await waitFor(() => expect(sent).toEqual([{ method: "PATCH", path: "/activities/100/done", body: { done: true } }]));
});

test("a follow-up comes back if it couldn't be saved", async () => {
  open();
  await userEvent.click(await screen.findByRole("checkbox"));
  expect(await screen.findByText("No answer for /activities/100/done")).toBeInTheDocument();
  expect(screen.getByRole("checkbox")).toBeInTheDocument();
});
