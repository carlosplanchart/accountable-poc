import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { AppRoutes } from "../../routes";
import { makeDeal } from "../../test/records";
import { mockApi, renderApp } from "../../test/render";

const DEALS = [
  makeDeal({ id: 1, name: "Survey", stage: "new", value: 1000, probability: 10, expected_revenue: 100, is_late: true }),
  makeDeal({ id: 2, name: "Portal", value: 4000, expected_revenue: 2000, main_contact_name: null }),
  makeDeal({ id: 3, name: "Rollout", stage: "won", value: 9000, probability: 100, expected_revenue: 9000 }),
];
const card = (name: string) => screen.queryByRole("button", { name: new RegExp(name) });

beforeEach(async () => {
  mockApi({ "/deals": DEALS, "/deals/2": DEALS[1], "/deals/2/timeline": [] });
  renderApp(<AppRoutes />, "/pipeline");
  await screen.findByRole("region", { name: "New" });
});

test("each deal is in its stage's column, and the board counts only open deals", () => {
  expect(within(screen.getByRole("region", { name: "Won" })).getByText("Rollout")).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Open pipeline" })).toHaveTextContent("2 deals$5,000");
  expect(screen.getByRole("group", { name: "Expected revenue" })).toHaveTextContent("$2,100");
  expect(screen.getByRole("group", { name: "Won totals" })).toHaveTextContent("$9k · $9k expected");
});

test("a filter hides cards and leaves the totals alone", async () => {
  await userEvent.click(screen.getByRole("button", { name: "Late only · 1" }));
  expect(card("Survey")).toBeInTheDocument();
  expect(card("Portal")).not.toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Open pipeline" })).toHaveTextContent("2 deals$5,000");
});

test("Enter on a card opens the deal", async () => {
  card("Portal")!.focus();
  await userEvent.keyboard("{Enter}");
  expect(await screen.findByRole("heading", { level: 1, name: "Portal" })).toBeInTheDocument();
});
