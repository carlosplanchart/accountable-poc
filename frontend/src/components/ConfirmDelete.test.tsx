import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { mockApi, renderApp } from "../test/render";
import { ConfirmDelete } from "./ConfirmDelete";

test.each([
  [
    "organizations" as const,
    { contacts: 4, deals: 3, activities: 17 },
    "This also deletes 4 contacts, 3 deals and 17 activities. This can't be undone.",
  ],
  [
    "organizations" as const,
    { contacts: 1, deals: 0, activities: 0 },
    "This also deletes 1 contact. This can't be undone.",
  ],
  ["organizations" as const, { contacts: 0, deals: 0, activities: 0 }, "This can't be undone."],
  [
    "contacts" as const,
    { activities: 6, deals_unlinked: 2 },
    "This also deletes 6 activities. 2 deals will be kept with no main contact. This can't be undone.",
  ],
  [
    "contacts" as const,
    { activities: 0, deals_unlinked: 1 },
    "1 deal will be kept with no main contact. This can't be undone.",
  ],
  [
    "deals" as const,
    { activities: 9 },
    "This also deletes 9 activities, including stage changes. This can't be undone.",
  ],
])("%s with %o", async (kind, impact, text) => {
  mockApi({ [`/${kind}/7/delete-impact`]: impact });
  renderApp(<ConfirmDelete kind={kind} id={7} name="Acme Ltd" onClose={() => {}} />);
  expect(screen.getByRole("heading", { name: "Delete Acme Ltd?" })).toBeInTheDocument();
  expect(await screen.findByText(text)).toBeInTheDocument();
});

test("it deletes only when confirmed, and only once the counts are shown", async () => {
  const sent = mockApi({ "/deals/7/delete-impact": { activities: 1 }, "/deals/7": {} });
  const onClose = vi.fn();
  const onDeleted = vi.fn();
  renderApp(<ConfirmDelete kind="deals" id={7} name="Renewal" onClose={onClose} onDeleted={onDeleted} />);
  const button = screen.getByRole("button", { name: "Delete" });
  expect(button).toBeDisabled();
  await waitFor(() => expect(button).toBeEnabled());
  expect(sent).toEqual([]);
  await userEvent.click(button);
  await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
  expect(sent).toEqual([{ method: "DELETE", path: "/deals/7", body: undefined }]);
  expect(onClose).toHaveBeenCalledOnce();
});
