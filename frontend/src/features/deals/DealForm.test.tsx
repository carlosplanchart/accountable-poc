import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { mockApi, renderApp } from "../../test/render";
import { DealForm } from "./DealForm";

const LISTS = {
  "/organizations": [
    { id: 1, name: "Acme" },
    { id: 2, name: "Other" },
  ],
  "/contacts": [
    { id: 10, name: "Jane", organization_id: 1 },
    { id: 11, name: "Joe", organization_id: 1 },
    { id: 20, name: "Sam", organization_id: 2 },
  ],
};
const DEAL = {
  id: 5,
  name: "Renewal",
  organization_id: 1,
  organization_name: "Acme",
  main_contact_id: 10,
  main_contact_name: "Jane",
  stage: "proposal" as const,
  value: 1000.5,
  probability: 40,
  close_date: null,
  position: 0,
  expected_revenue: 400.2,
  is_late: false,
};

async function show(props: Partial<Parameters<typeof DealForm>[0]> = {}) {
  const sent = mockApi({ ...LISTS, "/deals": DEAL, "/deals/5": DEAL });
  const onClose = vi.fn();
  renderApp(<DealForm onClose={onClose} {...props} />);
  await screen.findByRole("dialog");
  return { sent, onClose };
}
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));
const contact = () => screen.getByLabelText<HTMLSelectElement>("Main contact");
const contactNames = () =>
  within(contact())
    .getAllByRole("option")
    .map((o) => o.textContent);
const probability = () => screen.getByLabelText(/^Probability/);

test("the required fields are marked, and it won't save without them", async () => {
  const { sent } = await show();
  await save();
  expect(await screen.findByText("Enter a name.")).toBeInTheDocument();
  expect(screen.getByText("Choose an organization.")).toBeInTheDocument();
  expect(screen.getByText("Enter a value.")).toBeInTheDocument();
  expect(screen.getByLabelText(/^Name/)).toBeInvalid();
  expect(sent).toEqual([]);
});

test.each(["-5", "abc", "1.234"])("%s is not a value", async (text) => {
  await show();
  await userEvent.type(screen.getByLabelText(/^Value/), text);
  await save();
  expect(await screen.findByText(/^Enter an amount of 0 or more/)).toBeInTheDocument();
});

test.each(["101", "-1", "12.5", " "])("%s is not a probability", async (text) => {
  await show();
  await userEvent.clear(probability());
  await userEvent.type(probability(), text);
  await save();
  expect(await screen.findByText("Enter a whole number from 0 to 100.")).toBeInTheDocument();
});

test("the contacts are the organization's, and one from elsewhere is cleared", async () => {
  await show();
  expect(contact()).toBeDisabled();
  await userEvent.selectOptions(screen.getByLabelText(/^Organization/), "Acme");
  expect(contactNames()).toEqual(["No contact", "Jane", "Joe"]);
  await userEvent.selectOptions(contact(), "Joe");
  await userEvent.selectOptions(screen.getByLabelText(/^Organization/), "Other");
  expect(contact().value).toBe("");
  expect(contactNames()).toEqual(["No contact", "Sam"]);
});

test("a new deal starts at the stage it's given", async () => {
  await show({ stage: "negotiation", organizationId: 2 });
  expect(screen.getByLabelText(/^Stage/)).toHaveValue("negotiation");
  expect(probability()).toHaveValue("75");
  expect(screen.getByLabelText(/^Organization/)).toHaveValue("2");
});

test("the probability follows the stage, and isn't sent unless it was typed", async () => {
  const { sent, onClose } = await show({ deal: DEAL });
  const stage = screen.getByLabelText(/^Stage/);
  expect(probability()).toHaveValue("40");
  await userEvent.selectOptions(stage, "Won");
  expect(probability()).toHaveValue("100");
  await userEvent.selectOptions(stage, "Proposal"); // back where it was
  expect(probability()).toHaveValue("40");
  await userEvent.selectOptions(stage, "Negotiation");
  await save();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sent[0]).toMatchObject({ method: "PUT", path: "/deals/5" });
  expect(sent[0].body).toMatchObject({ stage: "negotiation", probability: null, value: 1000.5, main_contact_id: 10 });
});

test("a typed probability stays when the stage changes", async () => {
  const { sent, onClose } = await show({ deal: DEAL });
  await userEvent.clear(probability());
  await userEvent.type(probability(), "66");
  await userEvent.selectOptions(screen.getByLabelText(/^Stage/), "Negotiation");
  expect(probability()).toHaveValue("66");
  await save();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sent[0].body).toMatchObject({ stage: "negotiation", probability: 66 });
});

test("what the server refuses is shown by the field", async () => {
  await show({ deal: DEAL });
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: [{ loc: ["body", "name"], msg: "Value error, Too short." }] }), {
        status: 422,
      }),
  );
  await save();
  expect(await screen.findByText("Too short.")).toBeInTheDocument();
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
