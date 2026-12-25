import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { renderApp } from "../test/render";
import { columnsOf, DataTable, type Columns } from "./DataTable";

type Row = { id: number; name: string; email: string | null; city: string; value: number };

const column = columnsOf<Row>();
const columns: Columns<Row> = [
  column.accessor("name", { header: "Name" }),
  column.accessor((row) => row.email ?? undefined, { id: "email", header: "Email", sortUndefined: "last" }),
  column.accessor("city", { header: "City" }),
  column.accessor("value", { header: "Value" }),
];

// The first row has no email, so the search can't rely on it to learn a column's type.
const rows: Row[] = Array.from({ length: 61 }, (_, i) => ({
  id: i + 1,
  name: `Person ${String(i + 1).padStart(2, "0")}`,
  email: i === 0 ? null : `p${i + 1}@${i % 2 ? "acme" : "other"}.example`,
  city: "Acmeville",
  value: (i * 37) % 61,
}));

function show(props: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  renderApp(
    <DataTable
      data={rows}
      columns={columns}
      searchIn={["name", "email"]}
      noun="contacts"
      addLabel="Add contact"
      hrefOf={(row) => `/contacts/${row.id}`}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
const search = () => screen.getByRole("searchbox", { name: "Search contacts" });

test("25 rows to a page, with a line that says which", async () => {
  show();
  expect(names()).toHaveLength(25);
  expect(screen.getByText("1–25 of 61")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("26–50 of 61")).toBeInTheDocument();
  expect(names()[0]).toBe("Person 26");
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("51–61 of 61")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
});

test("search looks in the listed columns, ignores case, and goes back to page 1", async () => {
  show();
  await userEvent.click(screen.getByRole("button", { name: "Next page" }));
  await userEvent.type(search(), "ACME");
  expect(screen.getByText("1–25 of 30")).toBeInTheDocument(); // by email, and not by city
  await userEvent.clear(search());
  await userEvent.type(search(), "person 07");
  expect(names()).toEqual(["Person 07"]);
});

test("a message when nothing matches", async () => {
  show();
  await userEvent.type(search(), "zzz");
  expect(screen.getByText('No contacts match "zzz"')).toBeInTheDocument();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
});

test("a message when there is nothing yet", () => {
  show({ data: [] });
  expect(screen.getByText("No contacts yet")).toBeInTheDocument();
});

test("a heading sorts, and a second click reverses it", async () => {
  show();
  const heading = screen.getByRole("columnheader", { name: "Value" });
  await userEvent.click(within(heading).getByRole("button"));
  expect(heading).toHaveAttribute("aria-sort", "ascending");
  const byValue = [...rows].sort((a, b) => a.value - b.value).map((r) => r.name);
  expect(names()).toEqual(byValue.slice(0, 25));
  await userEvent.click(within(heading).getByRole("button"));
  expect(heading).toHaveAttribute("aria-sort", "descending");
  expect(names()).toEqual(byValue.reverse().slice(0, 25));
  await userEvent.click(within(heading).getByRole("button"));
  expect(heading).toHaveAttribute("aria-sort", "ascending");
});

test("add, edit and delete", async () => {
  const { onAdd, onEdit, onDelete } = show();
  await userEvent.click(screen.getByRole("button", { name: "Add contact" }));
  await userEvent.click(screen.getByRole("button", { name: "Edit Person 03" }));
  await userEvent.click(screen.getByRole("button", { name: "Delete Person 04" }));
  expect(onAdd).toHaveBeenCalledOnce();
  expect(onEdit).toHaveBeenCalledExactlyOnceWith(rows[2]);
  expect(onDelete).toHaveBeenCalledExactlyOnceWith(rows[3]);
});
