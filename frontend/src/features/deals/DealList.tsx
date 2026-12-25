import { Link } from "react-router";
import type { Deal } from "../../api/client";
import styles from "../../components/CompactTable.module.css";
import { StageBadge } from "../../components/StageBadge";
import { usd } from "../../lib/money";
import { CloseDate } from "./CloseDate";

/** The deals on an organization's or a contact's page. */
export function DealList({ deals }: { deals: Deal[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Deal</th>
          <th>Stage</th>
          <th>Close date</th>
          <th className={styles.right}>Value</th>
        </tr>
      </thead>
      <tbody>
        {deals.map((deal) => (
          <tr key={deal.id}>
            <td>
              <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
            </td>
            <td>
              <StageBadge stage={deal.stage} />
            </td>
            <td>
              <CloseDate deal={deal} />
            </td>
            <td className={`num ${styles.right}`}>{usd(deal.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
