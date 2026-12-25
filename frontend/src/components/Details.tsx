import type { ReactNode } from "react";
import styles from "./Details.module.css";

/** A record's fields, as a list of labels and values. Pass null for a field that is empty. */
export function Details({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className={styles.details}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? <span className={styles.none}>None</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Headline figures, side by side. */
export function Figures({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className={`panel ${styles.figures}`}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A record's page: its details on the left, and what's linked to it on the right. */
export function RecordLayout({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.layout}>
      <aside className={`panel ${styles.side}`}>{side}</aside>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
