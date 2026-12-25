import { useState } from "react";
import { useMarkDone } from "../../api/activities";
import type { Activity, DashboardData } from "../../api/client";
import { EmptyState } from "../../components/EmptyState";
import { useToast } from "../../components/Toast";
import { formatDue } from "../../lib/dates";
import styles from "./Dashboard.module.css";
import { RecordLink } from "./RecordLink";

export function FollowUps({ followUps }: { followUps: DashboardData["follow_ups"] }) {
  const toast = useToast();
  const markDone = useMarkDone();
  // Ticked items go at once, and come back if that couldn't be saved.
  const [ticked, setTicked] = useState<number[]>([]);
  const left = (all: Activity[]) => all.filter(({ id }) => !ticked.includes(id));
  const overdue = left(followUps.overdue);
  const upcoming = left(followUps.upcoming);

  function finish(activity: Activity) {
    setTicked((ids) => [...ids, activity.id]);
    markDone.mutateAsync({ id: activity.id, done: true }).then(
      () => toast(`Done: ${activity.description}`),
      (error: Error) => {
        setTicked((ids) => ids.filter((id) => id !== activity.id));
        toast(error.message, { bad: true });
      },
    );
  }

  return (
    <section className="panel" aria-label="Follow-ups">
      <div className={styles.head}>
        <h2>Follow-ups</h2>
        <span className="note">
          {overdue.length} overdue · {upcoming.length} in the next 14 days
        </span>
      </div>
      {overdue.length + upcoming.length === 0 ? (
        <EmptyState>Nothing to follow up on</EmptyState>
      ) : (
        <ul className={styles.followUps}>
          {[...overdue, ...upcoming].map((activity) => {
            const late = activity.follow_up_state === "overdue";
            return (
              <li key={activity.id} className={late ? styles.overdue : undefined}>
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => finish(activity)}
                  aria-label={`Done: ${activity.description}`}
                  title="Done"
                />
                <div>
                  <p>{activity.description}</p>
                  <RecordLink activity={activity} />
                  <div className={styles.due}>
                    {late && "Overdue · "}
                    {formatDue(activity.follow_up_date!)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
