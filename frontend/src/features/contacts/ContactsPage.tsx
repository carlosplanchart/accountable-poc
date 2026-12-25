import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Contact, ContactStatus } from "../../api/client";
import { useContacts } from "../../api/contacts";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { columnsOf, DataTable, type Columns } from "../../components/DataTable";
import { Waiting } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { StatusBadge } from "../../components/StageBadge";
import { ContactForm } from "./ContactForm";

const STATUS_ORDER: ContactStatus[] = ["lead", "qualified", "customer"];
const FILTERS: { key: ContactStatus | "all"; name: string }[] = [
  { key: "all", name: "All" },
  { key: "lead", name: "Lead" },
  { key: "qualified", name: "Qualified" },
  { key: "customer", name: "Customer" },
];

const column = columnsOf<Contact>();
const columns: Columns<Contact> = [
  column.accessor("name", {
    header: "Name",
    sortFn: "text",
    cell: ({ row }) => <Link to={`/contacts/${row.original.id}`}>{row.original.name}</Link>,
  }),
  column.accessor("organization_name", {
    header: "Organization",
    sortFn: "text",
    cell: ({ row }) => (
      <Link to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</Link>
    ),
  }),
  column.accessor((c) => c.job_title ?? undefined, {
    id: "job_title",
    header: "Job title",
    sortFn: "text",
    sortUndefined: "last",
  }),
  column.accessor((c) => c.email ?? undefined, {
    id: "email",
    header: "Email",
    sortFn: "text",
    sortUndefined: "last",
    cell: ({ row: { original: c } }) => c.email && <a href={`mailto:${c.email}`}>{c.email}</a>,
  }),
  column.accessor((c) => c.phone ?? undefined, {
    id: "phone",
    header: "Phone",
    sortFn: "text",
    sortUndefined: "last",
    cell: ({ row }) => <span className="num">{row.original.phone}</span>,
  }),
  column.accessor((c) => STATUS_ORDER.indexOf(c.status), {
    id: "status",
    header: "Status",
    sortFn: "basic",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  }),
];

export function ContactsPage() {
  const { data, error } = useContacts();
  const [status, setStatus] = useState<ContactStatus | "all">("all");
  const [form, setForm] = useState<Contact | "new" | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const shown = useMemo(
    () => (data ?? []).filter((contact) => status === "all" || contact.status === status),
    [data, status],
  );
  const count = (key: ContactStatus | "all") =>
    data?.filter((contact) => key === "all" || contact.status === key).length;

  return (
    <>
      <PageHeader eyebrow="People we deal with" title="Contacts" />
      {data ? (
        <DataTable
          data={shown}
          columns={columns}
          searchIn={["name", "email", "job_title", "organization_name"]}
          noun="contacts"
          addLabel="Add contact"
          onAdd={() => setForm("new")}
          onEdit={setForm}
          onDelete={setDeleting}
          hrefOf={(contact) => `/contacts/${contact.id}`}
          filterKey={status}
          filters={
            <div className="chips" role="group" aria-label="Filter by status">
              {FILTERS.map(({ key, name }) => (
                <button key={key} className="chip" aria-pressed={status === key} onClick={() => setStatus(key)}>
                  {name} · {count(key)}
                </button>
              ))}
            </div>
          }
        />
      ) : (
        <Waiting error={error} />
      )}
      {form && <ContactForm contact={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
      {deleting && (
        <ConfirmDelete kind="contacts" id={deleting.id} name={deleting.name} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}
