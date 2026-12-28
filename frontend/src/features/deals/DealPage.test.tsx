import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { AppRoutes } from "../../routes";
import { makeDeal } from "../../test/records";
import { mockApi, renderApp } from "../../test/render";

const LATE = makeDeal({ close_date: "2026-01-12", is_late: true });

test("shows the figures, the late badge and the linked records", async () => {
  mockApi({ "/deals/5": LATE, "/deals/5/timeline": [] });
  renderApp(<AppRoutes />, "/deals/5");
  expect(await screen.findByText("$24,000")).toBeInTheDocument();
  expect(screen.getByText("12 Jan 2026")).toBeInTheDocument();
  expect(screen.getByText("Late")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Jane Smith" })).toHaveAttribute("href", "/contacts/10");
});

test("deleting from the page goes back to the list", async () => {
  mockApi({ "/deals/5": LATE, "/deals/5/timeline": [], "/deals/5/delete-impact": { activities: 0 }, "/deals": [] });
  renderApp(<AppRoutes />, "/deals/5");
  await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
  const confirm = await screen.findByRole("alertdialog");
  await waitFor(() => expect(within(confirm).getByRole("button", { name: "Delete" })).toBeEnabled());
  await userEvent.click(within(confirm).getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Deals" })).toBeInTheDocument();
});

test("the table marks a late deal and shows a missing contact", async () => {
  const onTime = makeDeal({ id: 6, name: "Survey", main_contact_id: null, main_contact_name: null });
  mockApi({ "/deals": [LATE, onTime] });
  renderApp(<AppRoutes />, "/deals");
  expect(await screen.findByRole("row", { name: /Renewal/ })).toHaveTextContent("Late");
  const row = screen.getByRole("row", { name: /Survey/ });
  expect(row).not.toHaveTextContent("Late");
  expect(row).toHaveTextContent("No contact");
});
