import type { Deal } from "../../api/client";
import { LateBadge } from "../../components/LateBadge";
import { formatDate } from "../../lib/dates";
import styles from "../../components/CompactTable.module.css";

/** A deal's close date, marked when the deal is late. */
export function CloseDate({ deal }: { deal: Deal }) {
  if (!deal.close_date) return <span className="note">None</span>;
  return (
    <span className={styles.date}>
      <span className={deal.is_late ? "num late-text" : "num"}>{formatDate(deal.close_date)}</span>
      {deal.is_late && <LateBadge />}
    </span>
  );
}
