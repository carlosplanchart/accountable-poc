import type { Deal } from "../../api/client";
import { LateBadge } from "../../components/LateBadge";
import { formatDate } from "../../lib/dates";
import { usd } from "../../lib/money";
import { stageInfo } from "../../lib/stages";
import styles from "./Board.module.css";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** What's on a card. The board adds the dragging. */
export function DealCard({ deal, lifted = false }: { deal: Deal; lifted?: boolean }) {
  const look = [
    styles.card,
    deal.is_late && styles.late,
    !stageInfo(deal.stage).open && styles.closed,
    lifted && styles.lifted,
  ];
  return (
    <div className={look.filter(Boolean).join(" ")}>
      {deal.is_late && (
        <span className={styles.latePill}>
          <LateBadge />
        </span>
      )}
      <div className={styles.value}>{usd(deal.value)}</div>
      <div className={styles.expected}>
        {deal.probability}% · {usd(deal.expected_revenue)} expected
      </div>
      <div className={styles.name}>{deal.name}</div>
      <div className={styles.organization}>{deal.organization_name}</div>
      <div className={styles.foot}>
        <span className={deal.is_late ? "late-text" : undefined}>
          {deal.close_date ? formatDate(deal.close_date) : "No close date"}
        </span>
        {deal.main_contact_name ? (
          <span className={styles.contact} title={deal.main_contact_name}>
            <span className={styles.initials} aria-hidden>
              {initials(deal.main_contact_name)}
            </span>
            {deal.main_contact_name.split(" ")[0]}
          </span>
        ) : (
          <span>No contact</span>
        )}
      </div>
    </div>
  );
}
