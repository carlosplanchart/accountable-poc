import type { ReactNode } from "react";
import styles from "./Dashboard.module.css";

/** The box that follows the pointer on a chart. */
export function ChartTooltip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.tooltip}>
      <div>{title}</div>
      <strong>{children}</strong>
    </div>
  );
}

/** What both charts share, so that their axes look the same. */
export const AXIS = {
  tick: { fill: "var(--ink-muted)", fontSize: 11, fontFamily: "var(--mono)" },
  axisLine: false,
  tickLine: false,
} as const;
