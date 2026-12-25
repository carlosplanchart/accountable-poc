import type { Activity } from "../../api/client";
import { EmptyState } from "../../components/EmptyState";
import { formatDateTime, formatRelative } from "../../lib/dates";
import { ActivityIcon, activityTypeName } from "../activities/ActivityIcon";
import styles from "./Dashboard.module.css";
import { RecordLink } from "./RecordLink";

export function RecentActivity({ recent }: { recent: Activity[] }) {
  return (
    <section className="panel" aria-label="Recent activity">
      <h2>Recent activity</h2>
      {recent.length === 0 ? (
        <EmptyState>Nothing has happened yet</EmptyState>
      ) : (
        <ul className={styles.recent}>
          {recent.map((activity) => (
            <li key={activity.id}>
              <ActivityIcon type={activity.type} />
              <div>
                {activity.type !== "stage_change" && `${activityTypeName(activity.type)}: `}
                {activity.description} · <RecordLink activity={activity} />
              </div>
              <time dateTime={activity.occurred_at} title={formatDateTime(activity.occurred_at)}>
                {formatRelative(activity.occurred_at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
