import type { DashboardData } from "../../api/client";
import { plural } from "../../lib/dates";
import { usd, usdFigure } from "../../lib/money";
import styles from "./Dashboard.module.css";
import { monthName } from "./months";

export function KeyFigures({ figures, monthly }: Pick<DashboardData, "figures" | "monthly">) {
  const last = monthName(monthly.at(-2)!.month);
  const change = figures.won_change_percent;
  return (
    <dl className={styles.figures}>
      <Figure label={`Revenue won in ${monthName(monthly.at(-1)!.month)}`} amount={figures.won_this_month} big>
        {change === null ? (
          <dd className={styles.change}>Nothing won in {last}</dd>
        ) : change === 0 ? (
          <dd className={styles.change}>Same as {last}</dd>
        ) : (
          <dd className={change > 0 ? `${styles.change} ${styles.up}` : styles.change}>
            {change > 0 ? "▲" : "▼"} {Math.abs(change)}% on {last}
          </dd>
        )}
      </Figure>
      <Figure label={`Open pipeline · ${plural(figures.open_count, "deal")}`} amount={figures.open_value} />
      <Figure label="Expected revenue" amount={figures.expected_revenue} />
      <div>
        <dt>Win rate, last 12 months</dt>
        <dd className={styles.figure}>{figures.win_rate === null ? "–" : `${figures.win_rate}%`}</dd>
      </div>
    </dl>
  );
}

type FigureProps = { label: string; amount: number; big?: boolean; children?: React.ReactNode };

function Figure({ label, amount, big, children }: FigureProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={big ? `${styles.figure} ${styles.big}` : styles.figure} title={usd(amount)}>
        {usdFigure(amount)}
      </dd>
      {children}
    </div>
  );
}
