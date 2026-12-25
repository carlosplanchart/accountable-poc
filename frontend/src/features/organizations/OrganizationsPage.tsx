import { useState } from "react";
import { Link } from "react-router";
import type { Organization } from "../../api/client";
import { useOrganizations } from "../../api/organizations";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { columnsOf, DataTable, type Columns } from "../../components/DataTable";
import { Waiting } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { usd } from "../../lib/money";
import { OrganizationForm } from "./OrganizationForm";
import { Website } from "./Website";

const column = columnsOf<Organization>();
const columns: Columns<Organization> = [
  column.accessor("name", {
    header: "Name",
    sortFn: "text",
    cell: ({ row }) => <Link to={`/organizations/${row.original.id}`}>{row.original.name}</Link>,
  }),
  column.accessor((o) => o.industry ?? undefined, {
    id: "industry",
    header: "Industry",
    sortFn: "text",
    sortUndefined: "last",
  }),
  column.accessor((o) => o.website ?? undefined, {
    id: "website",
    header: "Website",
    sortFn: "text",
    sortUndefined: "last",
    cell: ({ row }) => row.original.website && <Website address={row.original.website} />,
  }),
  column.accessor("contact_count", { header: "Contacts", sortFn: "basic" }),
  column.accessor("open_deal_count", { header: "Open deals", sortFn: "basic" }),
  column.accessor("open_value", {
    header: "Open value",
    sortFn: "basic",
    cell: ({ row }) => usd(row.original.open_value),
  }),
];

export function OrganizationsPage() {
  const { data, error } = useOrganizations();
  const [form, setForm] = useState<Organization | "new" | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  return (
    <>
      <PageHeader eyebrow="Companies we do business with" title="Organizations" />
      {data ? (
        <DataTable
          data={data}
          columns={columns}
          searchIn={["name", "industry", "website"]}
          numeric={["contact_count", "open_deal_count", "open_value"]}
          noun="organizations"
          addLabel="Add organization"
          onAdd={() => setForm("new")}
          onEdit={setForm}
          onDelete={setDeleting}
          hrefOf={(o) => `/organizations/${o.id}`}
        />
      ) : (
        <Waiting error={error} />
      )}
      {form && <OrganizationForm organization={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
      {deleting && (
        <ConfirmDelete
          kind="organizations"
          id={deleting.id}
          name={deleting.name}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
