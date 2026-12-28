import type { UseQueryResult } from "@tanstack/react-query";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useMarkDone } from "../../api/activities";
import type { Activity } from "../../api/client";
import { ConfirmDelete } from "../../components/ConfirmDelete";
import { EmptyState, Waiting } from "../../components/EmptyState";
import { useToast } from "../../components/Toast";
import { formatDateTime, formatDue, formatRelative } from "../../lib/dates";
import { ActivityForm } from "./ActivityForm";
import { ActivityIcon, activityTypeName } from "./ActivityIcon";
import styles from "./Timeline.module.css";

type Props = {
  timeline: UseQueryResult<Activity[]>;
  organizationId: number;
  /** The record whose page this is. */
  contactId?: number;
  dealId?: number;
};

export function Timeline({ timeline, organizationId, contactId, dealId }: Props) {
  const toast = useToast();
  const markDone = useMarkDone();
  const [form, setForm] = useState<Activity | "new" | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  const finish = (id: number) =>
    markDone.mutate(
      { id, done: true },
      {
        onSuccess: () => toast("Follow-up done"),
        onError: (error) => toast(error.message, { bad: true }),
      },
    );

  return (
    <section className="panel" aria-label="Timeline">
      <div className="panel-head">
        <h2>Timeline</h2>
        <button className="btn btn-primary btn-small" onClick={() => setForm("new")}>
          <Plus size={14} aria-hidden /> Log activity
        </button>
      </div>
      {!timeline.data ? (
        <Waiting error={timeline.error} />
      ) : timeline.data.length === 0 ? (
        <EmptyState>Nothing has happened here yet</EmptyState>
      ) : (
        <ol className={styles.list}>
          {timeline.data.map((activity) => (
            <li key={activity.id} className={styles.entry}>
              <ActivityIcon type={activity.type} />
              <div className={styles.body}>
                <p className={styles.description}>{activity.description}</p>
                <p className={styles.meta}>
                  <time dateTime={activity.occurred_at} title={formatDateTime(activity.occurred_at)}>
                    {formatRelative(activity.occurred_at)}
                  </time>
                  {activity.deal_id && activity.deal_id !== dealId && (
                    <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>
                  )}
                  {activity.contact_id && activity.contact_id !== contactId && (
                    <Link to={`/contacts/${activity.contact_id}`}>{activity.contact_name}</Link>
                  )}
                </p>
                <FollowUp activity={activity} />
              </div>
              {activity.type !== "stage_change" && (
                <div className={styles.actions}>
                  {activity.follow_up_date && !activity.follow_up_done && (
                    <button
                      className="btn btn-quiet btn-small"
                      disabled={markDone.isPending}
                      onClick={() => finish(activity.id)}
                    >
                      <Check size={14} aria-hidden /> Mark done
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    aria-label="Edit activity"
                    title="Edit"
                    onClick={() => setForm(activity)}
                  >
                    <Pencil size={15} aria-hidden />
                  </button>
                  <button
                    className="icon-btn icon-btn-danger"
                    aria-label="Delete activity"
                    title="Delete"
                    onClick={() => setDeleting(activity)}
                  >
                    <Trash2 size={15} aria-hidden />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {form && (
        <ActivityForm
          activity={form === "new" ? undefined : form}
          organizationId={organizationId}
          contactId={contactId}
          dealId={dealId}
          onClose={() => setForm(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          kind="activities"
          id={deleting.id}
          name={`this ${activityTypeName(deleting.type).toLowerCase()}`}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}

const STATES = {
  overdue: { label: "Overdue", className: styles.overdue },
  due: { label: "Due", className: styles.due },
  done: { label: "Done", className: styles.done },
};

function FollowUp({ activity }: { activity: Activity }) {
  if (!activity.follow_up_date || !activity.follow_up_state) return null;
  const { label, className } = STATES[activity.follow_up_state];
  return (
    <p className={`${styles.followUp} ${className}`}>
      Follow-up · {label} · {formatDue(activity.follow_up_date)}
    </p>
  );
}
