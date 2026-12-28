import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { AppRoutes } from "../../routes";
import { makeContact, makeDeal, makeOrganization } from "../../test/records";
import { mockApi, renderApp } from "../../test/render";

const ACME = { ...makeOrganization(), won_value: 1_500_000, contacts: [makeContact()], deals: [makeDeal()] };

function open(path: string, answers: Record<string, unknown> = {}) {
  const sent = mockApi({ "/organizations/1": ACME, "/organizations": [makeOrganization()], ...answers });
  renderApp(<AppRoutes />, path);
  return sent;
}

test("shows the figures, the contacts and the deals", async () => {
  open("/organizations/1");
  expect(await screen.findByText("$1.5M")).toBeInTheDocument();
  const contacts = screen.getByRole("region", { name: "Contacts" });
  expect(within(contacts).getByRole("link", { name: "Jane Smith" })).toHaveAttribute("href", "/contacts/10");
  const deals = screen.getByRole("region", { name: "Deals" });
  expect(within(deals).getByRole("link", { name: "Renewal" })).toHaveAttribute("href", "/deals/5");
});

test("an organization with nothing linked to it says so", async () => {
  open("/organizations/1", { "/organizations/1": { ...ACME, contacts: [], deals: [] } });
  expect(await screen.findByText("No contacts yet")).toBeInTheDocument();
  expect(screen.getByText("No deals yet")).toBeInTheDocument();
});

test.each([
  ["acme.example", "https://acme.example"],
  ["http://acme.example", "http://acme.example"],
  ["javascript:alert(1)", "https://javascript:alert(1)"],
])("the website %s opens %s", async (website, href) => {
  open("/organizations", { "/organizations": [makeOrganization({ website })] });
  expect(await screen.findByRole("link", { name: website })).toHaveAttribute("href", href);
});

test("editing saves the changed fields and closes the form", async () => {
  const sent = open("/organizations/1");
  await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  const name = screen.getByLabelText(/^Name/);
  await userEvent.clear(name);
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Enter a name.")).toBeInTheDocument();
  await userEvent.type(name, "Acme Group");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(sent).toEqual([
    {
      method: "PUT",
      path: "/organizations/1",
      body: { name: "Acme Group", website: "acme.example", industry: "Retail", notes: "" },
    },
  ]);
});
