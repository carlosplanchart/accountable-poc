import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./PageHeader.module.css";

type Props = {
  eyebrow?: string;
  /** On a record's page: the way back to its list. */
  back?: { to: string; label: string };
  title: string;
  badge?: ReactNode;
  children?: ReactNode;
};

export function PageHeader({ eyebrow, back, title, badge, children }: Props) {
  return (
    <header className={styles.header}>
      <title>{`${title} · Accountable`}</title>
      <div>
        {back ? (
          <Link to={back.to} className={styles.back}>
            <ArrowLeft size={14} aria-hidden /> {back.label}
          </Link>
        ) : (
          <div className="eyebrow">{eyebrow}</div>
        )}
        <div className={styles.title}>
          <h1>{title}</h1>
          {badge}
        </div>
      </div>
      <div className={styles.actions}>{children}</div>
    </header>
  );
}
