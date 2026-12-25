import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { ContactPageData } from "../../api/client";
import { useContact, useContactTimeline } from "../../api/contacts";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { Details, RecordLayout } from "../../components/Details";
import { EmptyState, Waiting } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { StatusBadge } from "../../components/StageBadge";
import { useRecordId } from "../../lib/useRecordId";
import { Timeline } from "../activities/Timeline";
import { DealList } from "../deals/DealList";
import { ContactForm } from "./ContactForm";

export function ContactPage() {
  const id = useRecordId();
  const { data: contact, error } = useContact(id);
  if (error || !contact) return <Waiting error={error} />;
  return <Loaded key={id} contact={contact} />;
}

function Loaded({ contact }: { contact: ContactPageData }) {
  const navigate = useNavigate();
  const timeline = useContactTimeline(contact.id);
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <PageHeader
        back={{ to: "/contacts", label: "Contacts" }}
        title={contact.name}
        badge={<StatusBadge status={contact.status} />}
      >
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
                [
                  "Organization",
                  <Link to={`/organizations/${contact.organization_id}`}>{contact.organization_name}</Link>,
                ],
                ["Job title", contact.job_title],
                ["Email", contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>],
                ["Phone", contact.phone && <a href={`tel:${contact.phone}`}>{contact.phone}</a>],
              ]}
            />
          </>
        }
      >
        <section className="panel" aria-label="Deals">
          <div className="panel-head">
            <h2>Deals</h2>
            <span className="note">Where {contact.name} is the main contact</span>
          </div>
          {contact.deals.length ? <DealList deals={contact.deals} /> : <EmptyState>No deals yet</EmptyState>}
        </section>
        <Timeline timeline={timeline} organizationId={contact.organization_id} contactId={contact.id} />
      </RecordLayout>
      {open === "edit" && <ContactForm contact={contact} onClose={close} />}
      {open === "delete" && (
        <ConfirmDelete
          kind="contacts"
          id={contact.id}
          name={contact.name}
          onClose={close}
          onDeleted={() => navigate("/contacts")}
        />
      )}
    </>
  );
}
