import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

/** What a page shows until its data is there, or if it can't be read. */
export function Waiting({ error }: { error: Error | null }) {
  return error ? <EmptyState>{error.message}</EmptyState> : <p className={styles.loading}>Loading</p>;
}
