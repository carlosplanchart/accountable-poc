import { usd, usdShort } from "../../lib/money";
import type { StageInfo } from "../../lib/stages";
import type { Totals } from "./boardState";
import styles from "./Board.module.css";

/** A column's heading: a chevron in the stage's color, with the column's figures. */
export function StageHeader({ stage, totals }: { stage: StageInfo; totals: Totals }) {
  const figures = `${usdShort(totals.value)} · ${usdShort(totals.expected)} expected`;
  return (
    <div
      className={styles.chevron}
      style={{ background: stage.fill, color: stage.on }}
      role="group"
      aria-label={`${stage.name} totals`}
    >
      <div className={styles.chevronTop}>
        <h2>{stage.name}</h2>
        <span key={totals.count} className={`${styles.count} ${styles.changed}`}>
          {totals.count}
        </span>
      </div>
      {/* A new key plays the short animation again whenever the figures change. */}
      <div
        key={figures}
        className={`${styles.chevronFigures} ${styles.changed}`}
        title={`${usd(totals.value)} · ${usd(totals.expected)} expected`}
      >
        {figures}
      </div>
    </div>
  );
}
