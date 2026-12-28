import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { AppRoutes } from "../../routes";
import { makeActivity, makeContact, makeDeal } from "../../test/records";
import { mockApi, renderApp } from "../../test/render";

const CONTACT = { ...makeContact(), deals: [makeDeal()] };
const TIMELINE = [
  makeActivity({
    id: 1,
    type: "stage_change",
    description: "Moved from New to Proposal",
    deal_id: 5,
    deal_name: "Renewal",
  }),
  makeActivity({ id: 2, description: "Call back", follow_up_date: "2026-12-01", follow_up_state: "overdue" }),
];

function open(path: string, answers: Record<string, unknown> = {}) {
  const sent = mockApi({ "/contacts/10": CONTACT, "/contacts/10/timeline": TIMELINE, ...answers });
  renderApp(<AppRoutes />, path);
  return sent;
}
const entry = async (text: string) => (await screen.findByText(text)).closest("li")!;

test("shows the contact's organization and deals", async () => {
  open("/contacts/10");
  expect(await screen.findByRole("heading", { level: 1, name: "Jane Smith" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute("href", "/organizations/1");
  const deals = screen.getByRole("region", { name: "Deals" });
  expect(within(deals).getByRole("link", { name: "Renewal" })).toHaveAttribute("href", "/deals/5");
});

test("only what the user logged can be changed", async () => {
  open("/contacts/10");
  expect(within(await entry("Moved from New to Proposal")).queryByRole("button")).not.toBeInTheDocument();
  expect(within(await entry("Call back")).getByRole("button", { name: "Edit activity" })).toBeInTheDocument();
});

test("a follow-up can be marked done", async () => {
  const sent = open("/contacts/10", { "/activities/2/done": {} });
  await userEvent.click(within(await entry("Call back")).getByRole("button", { name: "Mark done" }));
  await waitFor(() => expect(sent).toEqual([{ method: "PATCH", path: "/activities/2/done", body: { done: true } }]));
});

test("an empty timeline says so", async () => {
  open("/contacts/10", { "/contacts/10/timeline": [] });
  expect(await screen.findByText("Nothing has happened here yet")).toBeInTheDocument();
});

test("a contact that doesn't exist shows the server's message", async () => {
  open("/contacts/99");
  expect(await screen.findByText("No answer for /contacts/99")).toBeInTheDocument();
});

test("the status chips count the contacts and filter the table", async () => {
  const customer = makeContact({ id: 11, name: "Sam Lee", status: "customer" });
  open("/contacts", { "/contacts": [makeContact(), customer] });
  await userEvent.click(await screen.findByRole("button", { name: "Customer · 1" }));
  expect(screen.getByRole("link", { name: "Sam Lee" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Jane Smith" })).not.toBeInTheDocument();
});
