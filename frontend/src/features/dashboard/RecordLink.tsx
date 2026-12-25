import { Link } from "react-router";
import type { Activity } from "../../api/client";

/** The deal an activity is about, or else the contact. */
export function RecordLink({ activity }: { activity: Activity }) {
  return activity.deal_id ? (
    <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>
  ) : (
    <Link to={`/contacts/${activity.contact_id}`}>{activity.contact_name}</Link>
  );
}
