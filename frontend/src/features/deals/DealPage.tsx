import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Deal } from "../../api/client";
import { useDeal, useDealTimeline } from "../../api/deals";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { Details, Figures, RecordLayout } from "../../components/Details";
import { Waiting } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { StageBadge } from "../../components/StageBadge";
import { usd } from "../../lib/money";
import { useRecordId } from "../../lib/useRecordId";
import { Timeline } from "../activities/Timeline";
import { CloseDate } from "./CloseDate";
import { DealForm } from "./DealForm";

export function DealPage() {
  const id = useRecordId();
  const { data: deal, error } = useDeal(id);
  if (error || !deal) return <Waiting error={error} />;
  return <Loaded key={id} deal={deal} />;
}

function Loaded({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const timeline = useDealTimeline(deal.id);
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <PageHeader
        back={{ to: "/deals", label: "Deals" }}
        title={deal.name}
        badge={<StageBadge stage={deal.stage} />}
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
                ["Organization", <Link to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</Link>],
                [
                  "Main contact",
                  deal.main_contact_id && (
                    <Link to={`/contacts/${deal.main_contact_id}`}>{deal.main_contact_name}</Link>
                  ),
                ],
                ["Stage", <StageBadge stage={deal.stage} />],
                ["Close date", <CloseDate deal={deal} />],
              ]}
            />
          </>
        }
      >
        <Figures
          items={[
            ["Value", usd(deal.value)],
            ["Probability of close", `${deal.probability}%`],
            ["Expected revenue", usd(deal.expected_revenue)],
          ]}
        />
        <Timeline timeline={timeline} organizationId={deal.organization_id} dealId={deal.id} />
      </RecordLayout>
      {open === "edit" && <DealForm deal={deal} onClose={close} />}
      {open === "delete" && (
        <ConfirmDelete
          kind="deals"
          id={deal.id}
          name={deal.name}
          onClose={close}
          onDeleted={() => navigate("/deals")}
        />
      )}
    </>
  );
}
