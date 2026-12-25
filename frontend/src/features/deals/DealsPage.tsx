import { useState } from "react";
import { Link } from "react-router";
import type { Deal } from "../../api/client";
import { useDeals } from "../../api/deals";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { columnsOf, DataTable, type Columns } from "../../components/DataTable";
import { Waiting } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { StageBadge } from "../../components/StageBadge";
import { usd } from "../../lib/money";
import { stageOrder } from "../../lib/stages";
import { CloseDate } from "./CloseDate";
import { DealForm } from "./DealForm";

const column = columnsOf<Deal>();
const columns: Columns<Deal> = [
  column.accessor("name", {
    header: "Name",
    sortFn: "text",
    cell: ({ row }) => <Link to={`/deals/${row.original.id}`}>{row.original.name}</Link>,
  }),
  column.accessor("organization_name", {
    header: "Organization",
    sortFn: "text",
    cell: ({ row }) => (
      <Link to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</Link>
    ),
  }),
  column.accessor((d) => d.main_contact_name ?? undefined, {
    id: "main_contact_name",
    header: "Main contact",
    sortFn: "text",
    sortUndefined: "last",
    cell: ({ row: { original: d } }) =>
      d.main_contact_id ? (
        <Link to={`/contacts/${d.main_contact_id}`}>{d.main_contact_name}</Link>
      ) : (
        <span className="note">No contact</span>
      ),
  }),
  column.accessor((d) => stageOrder(d.stage), {
    id: "stage",
    header: "Stage",
    sortFn: "basic",
    cell: ({ row }) => <StageBadge stage={row.original.stage} />,
  }),
  column.accessor("value", { header: "Value", sortFn: "basic", cell: ({ row }) => usd(row.original.value) }),
  column.accessor("probability", {
    header: "Probability",
    sortFn: "basic",
    cell: ({ row }) => `${row.original.probability}%`,
  }),
  column.accessor("expected_revenue", {
    header: "Expected revenue",
    sortFn: "basic",
    cell: ({ row }) => usd(row.original.expected_revenue),
  }),
  column.accessor((d) => d.close_date ?? undefined, {
    id: "close_date",
    header: "Close date",
    sortFn: "basic",
    sortUndefined: "last",
    cell: ({ row }) => <CloseDate deal={row.original} />,
  }),
];

export function DealsPage() {
  const { data, error } = useDeals();
  const [form, setForm] = useState<Deal | "new" | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  return (
    <>
      <PageHeader eyebrow="Potential sales" title="Deals" />
      {data ? (
        <DataTable
          data={data}
          columns={columns}
          searchIn={["name", "organization_name", "main_contact_name"]}
          numeric={["value", "probability", "expected_revenue"]}
          noun="deals"
          addLabel="Add deal"
          onAdd={() => setForm("new")}
          onEdit={setForm}
          onDelete={setDeleting}
          hrefOf={(deal) => `/deals/${deal.id}`}
        />
      ) : (
        <Waiting error={error} />
      )}
      {form && <DealForm deal={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
      {deleting && (
        <ConfirmDelete kind="deals" id={deleting.id} name={deleting.name} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}
