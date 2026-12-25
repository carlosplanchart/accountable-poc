import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardData } from "../../api/client";
import { AXIS, ChartTooltip } from "./ChartTooltip";
import styles from "./Dashboard.module.css";
import { monthFull, monthShort } from "./months";

type Month = DashboardData["monthly"][number];

/** The bar chart: how many deals were won and lost in each of the last 12 months. */
export function WonLostChart({ monthly }: { monthly: Month[] }) {
  return (
    <section className="panel" aria-label="Deals won and lost">
      <div className={styles.head}>
        <h2>Deals won and lost</h2>
        <span className={styles.legend}>
          <span>
            <i style={{ background: "var(--sea)" }} /> Won
          </span>
          <span>
            <i style={{ background: "var(--cerulean)" }} /> Lost
          </span>
        </span>
      </div>
      <p className="note">Number of deals by close month</p>
      <div
        className={styles.barChart}
        role="img"
        aria-label={monthly.map((m) => `${monthShort(m.month)} ${m.won_count} won, ${m.lost_count} lost`).join("; ")}
      >
        <ResponsiveContainer>
          <BarChart data={monthly} margin={{ top: 18, right: 7, bottom: 6, left: 0 }} barGap={2} barCategoryGap="13%">
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="month"
              tickFormatter={(month: string) => monthShort(month)[0]}
              interval={0}
              height={28}
              tickMargin={5}
              {...AXIS}
            />
            <YAxis
              allowDecimals={false}
              domain={[0, (most: number) => Math.max(3, most)]}
              tickCount={4}
              width={26}
              {...AXIS}
            />
            <Tooltip
              cursor={{ fill: "var(--bg)" }}
              content={({ active, payload }) => {
                const month = payload?.[0]?.payload as Month | undefined;
                return active && month ? (
                  <ChartTooltip title={monthFull(month.month)}>
                    {month.won_count} won, {month.lost_count} lost
                  </ChartTooltip>
                ) : null;
              }}
            />
            <Bar dataKey="won_count" fill="var(--sea)" maxBarSize={14} radius={6} animationDuration={400} />
            <Bar
              dataKey="lost_count"
              fill="var(--cerulean)"
              maxBarSize={14}
              radius={6}
              animationDuration={400}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
