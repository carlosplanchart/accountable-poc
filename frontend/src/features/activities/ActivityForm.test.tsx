import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { mockApi, renderApp } from "../../test/render";
import { ActivityForm } from "./ActivityForm";

async function show(props: Partial<Parameters<typeof ActivityForm>[0]> = {}) {
  const sent = mockApi({
    "/contacts": [
      { id: 1, name: "Jane", organization_id: 1 },
      { id: 2, name: "Sam", organization_id: 2 },
    ],
    "/deals": [{ id: 5, name: "Renewal", organization_id: 1 }],
    "/activities": {},
  });
  const onClose = vi.fn();
  renderApp(<ActivityForm organizationId={1} onClose={onClose} {...props} />);
  await screen.findByRole("dialog", { name: "Log activity" });
  return { sent, onClose };
}
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

test("a contact or a deal is required", async () => {
  const { sent, onClose } = await show({ contactId: 1 });
  expect(screen.queryByRole("option", { name: "Sam" })).not.toBeInTheDocument(); // another organization
  await userEvent.type(screen.getByLabelText(/^Description/), "Spoke");
  await userEvent.selectOptions(screen.getByLabelText("Contact"), "No contact");
  await save();
  expect(await screen.findByText("Choose a contact or a deal.")).toBeInTheDocument();
  expect(sent).toEqual([]);
  await userEvent.selectOptions(screen.getByLabelText("Deal"), "Renewal");
  await waitFor(() => expect(screen.queryByText("Choose a contact or a deal.")).not.toBeInTheDocument());
  await save();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sent[0].body).toMatchObject({ contact_id: null, deal_id: 5 });
});

test("it starts as a note dated now, and the follow-up date is optional", async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 23, 14, 5), toFake: ["Date"] });
  const { sent, onClose } = await show({ dealId: 5 });
  await userEvent.type(screen.getByLabelText(/^Description/), "Spoke");
  await save();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  // Logged on the deal alone: the main contact's timeline includes it anyway (decision 5).
  expect(sent[0].body).toEqual({
    type: "note",
    contact_id: null,
    deal_id: 5,
    description: "Spoke",
    occurred_at: "2026-12-23T14:05",
    follow_up_date: null,
    follow_up_done: false,
  });
});
