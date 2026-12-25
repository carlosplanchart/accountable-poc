import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { mockApi, renderApp } from "../../test/render";
import { ContactForm } from "./ContactForm";

async function show() {
  const sent = mockApi({ "/organizations": [{ id: 1, name: "Acme" }], "/contacts": { id: 9, name: "Jane" } });
  const onClose = vi.fn();
  renderApp(<ContactForm onClose={onClose} />);
  await screen.findByRole("dialog", { name: "Add contact" });
  return { sent, onClose };
}
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

test("a new contact starts as a lead, and needs a name and an organization", async () => {
  const { sent } = await show();
  expect(screen.getByLabelText("Status")).toHaveValue("lead");
  await save();
  expect(await screen.findByText("Enter a name.")).toBeInTheDocument();
  expect(screen.getByText("Choose an organization.")).toBeInTheDocument();
  expect(sent).toEqual([]);
});

test("an email has to look like one, and can be left out", async () => {
  const { sent, onClose } = await show();
  await userEvent.type(screen.getByLabelText(/^Name/), "Jane");
  await userEvent.selectOptions(screen.getByLabelText(/^Organization/), "Acme");
  const email = screen.getByLabelText("Email");
  for (const bad of ["jane", "jane@acme", "@acme.com"]) {
    await userEvent.clear(email);
    await userEvent.type(email, bad);
    await save();
    expect(await screen.findByText("Enter an email address like name@example.com.")).toBeInTheDocument();
  }
  expect(sent).toEqual([]);
  await userEvent.clear(email);
  await save();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(sent[0].body).toMatchObject({ name: "Jane", organization_id: 1, status: "lead", email: "" });
});
