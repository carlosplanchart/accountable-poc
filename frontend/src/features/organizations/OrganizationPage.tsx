import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useOrganization } from "../../api/organizations";
import styles from "../../components/CompactTable.module.css";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { Details, Figures, RecordLayout } from "../../components/Details";
import { EmptyState, Waiting } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { StatusBadge } from "../../components/StageBadge";
import { usdFigure } from "../../lib/money";
import { useRecordId } from "../../lib/useRecordId";
import { ContactForm } from "../contacts/ContactForm";
import { DealForm } from "../deals/DealForm";
import { DealList } from "../deals/DealList";
import { OrganizationForm } from "./OrganizationForm";
import { Website } from "./Website";

export function OrganizationPage() {
  const id = useRecordId();
  const navigate = useNavigate();
  const { data: organization, error } = useOrganization(id);
  const [open, setOpen] = useState<"edit" | "delete" | "contact" | "deal" | null>(null);
  const close = () => setOpen(null);
  if (error || !organization) return <Waiting error={error} />;
  const { contacts, deals } = organization;

  return (
    <>
      <PageHeader back={{ to: "/organizations", label: "Organizations" }} title={organization.name}>
        <button className="btn" onClick={() => setOpen("edit")}>
          Edit
        </button>
        <button className="btn" onClick={() => setOpen("delete")}>
          Delete
        </button>
      </PageHeader>
      <RecordLayout
        side={
          <>
            <h2>Details</h2>
            <Details
              items={[
                ["Industry", organization.industry],
                ["Website", organization.website && <Website address={organization.website} />],
                ["Notes", organization.notes],
              ]}
            />
          </>
        }
      >
        <Figures
          items={[
            ["Open deals", organization.open_deal_count],
            ["Open value", usdFigure(organization.open_value)],
            ["Won value", usdFigure(organization.won_value)],
          ]}
        />
        <section className="panel" aria-label="Contacts">
          <div className="panel-head">
            <h2>Contacts</h2>
            <button className="btn btn-quiet btn-small" onClick={() => setOpen("contact")}>
              <Plus size={14} aria-hidden /> Add contact
            </button>
          </div>
          {contacts.length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Contact</th>
                  <th>Job title</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact.id}>
                    <td>
                      <Link to={`/contacts/${contact.id}`}>{contact.name}</Link>
                    </td>
                    <td>{contact.job_title}</td>
                    <td>{contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}</td>
                    <td>
                      <StatusBadge status={contact.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState>No contacts yet</EmptyState>
          )}
        </section>
        <section className="panel" aria-label="Deals">
          <div className="panel-head">
            <h2>Deals</h2>
            <button className="btn btn-quiet btn-small" onClick={() => setOpen("deal")}>
              <Plus size={14} aria-hidden /> Add deal
            </button>
          </div>
          {deals.length ? <DealList deals={deals} /> : <EmptyState>No deals yet</EmptyState>}
        </section>
      </RecordLayout>

      {open === "edit" && <OrganizationForm organization={organization} onClose={close} />}
      {open === "contact" && <ContactForm organizationId={id} onClose={close} />}
      {open === "deal" && <DealForm organizationId={id} onClose={close} />}
      {open === "delete" && (
        <ConfirmDelete
          kind="organizations"
          id={id}
          name={organization.name}
          onClose={close}
          onDeleted={() => navigate("/organizations")}
        />
      )}
    </>
  );
}
