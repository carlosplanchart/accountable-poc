import type { DashboardData } from "../../api/client";
import { plural } from "../../lib/dates";
import { usd, usdFigure } from "../../lib/money";
import { stageInfo } from "../../lib/stages";
import styles from "./Dashboard.module.css";

type Props = { stages: DashboardData["pipeline_by_stage"]; figures: DashboardData["figures"] };

export function PipelineByStage({ stages, figures }: Props) {
  const most = Math.max(...stages.map((stage) => stage.value), 1);
  return (
    <section className="panel" aria-label="Open pipeline by stage">
      <h2>Open pipeline by stage</h2>
      <p className="note">
        {usdFigure(figures.open_value)} across {plural(figures.open_count, "deal")}
      </p>
      <ul className={styles.stages}>
        {stages.map(({ stage, count, value }) => {
          const { name, mark } = stageInfo(stage);
          return (
            <li key={stage}>
              <div>
                <span>
                  {name} · {count}
                </span>
                <b>{usd(value)}</b>
              </div>
              <div className={styles.track}>
                <div style={{ width: `${(100 * value) / most}%`, background: mark }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
