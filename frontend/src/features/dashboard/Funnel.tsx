import type { DashboardData } from "../../api/client";
import { plural } from "../../lib/dates";
import { usd } from "../../lib/money";
import { stageInfo } from "../../lib/stages";
import styles from "./Dashboard.module.css";

const WIDTH = 330;
const HEIGHT = 250;
const GAP = 6;
// Narrow enough to look like a funnel, and wide enough for the stage's name.
const NARROWEST = 84;

/**
 * Drawn as SVG, because Recharts' funnel can't leave gaps between bands or put
 * each band's figures in line beside it, as the design does.
 */
export function Funnel({ funnel }: { funnel: DashboardData["funnel"] }) {
  const band = (HEIGHT - GAP * (funnel.length - 1)) / funnel.length;
  const most = funnel[0].value;
  const widthOf = (value: number) => (most ? Math.max(NARROWEST, (WIDTH * value) / most) : NARROWEST);
  return (
    <section className="panel" aria-label="Sales funnel">
      <h2>Sales funnel</h2>
      <p className="note">Value that reached each stage, open and won</p>
      <div className={styles.funnel}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden>
          {funnel.map(({ stage, value, count }, i) => {
            const { name, fill, on } = stageInfo(stage);
            const top = widthOf(value) / 2;
            const bottom = i < funnel.length - 1 ? widthOf(funnel[i + 1].value) / 2 : top * 0.85;
            const y = i * (band + GAP);
            const middle = WIDTH / 2;
            return (
              <g key={stage}>
                <title>{`${name}: ${usd(value)}, ${plural(count, "deal")}`}</title>
                <path
                  d={`M${middle - top},${y} H${middle + top} L${middle + bottom},${y + band} H${middle - bottom} Z`}
                  style={{ fill }}
                />
                <text x={middle} y={y + band / 2 + 4.5} textAnchor="middle" style={{ fill: on }}>
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
        <ul>
          {funnel.map(({ stage, value, count }) => (
            <li key={stage} aria-label={stageInfo(stage).name}>
              <b>{usd(value)}</b>
              <span>{plural(count, "deal")}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
