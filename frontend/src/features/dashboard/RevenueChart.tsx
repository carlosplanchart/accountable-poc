import { Area, AreaChart, CartesianGrid, Dot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardData } from "../../api/client";
import { usd, usdShort } from "../../lib/money";
import { AXIS, ChartTooltip } from "./ChartTooltip";
import styles from "./Dashboard.module.css";
import { monthFull, monthName, monthShort } from "./months";

type Month = DashboardData["monthly"][number];

/** The line chart: revenue won in each of the last 12 months. */
export function RevenueChart({ monthly, total }: { monthly: Month[]; total: number }) {
  const [first, last] = [monthly[0].month, monthly.at(-1)!.month];
  const from = first.slice(0, 4) === last.slice(0, 4) ? monthName(first) : monthFull(first);
  return (
    <section className={styles.revenue} aria-label="Revenue won by month">
      <div className={styles.head}>
        <h2>Revenue won by month</h2>
        <span className="note">
          {usd(total)} won from {from} to {monthFull(last)}
        </span>
      </div>
      <div
        className={styles.revenueChart}
        role="img"
        aria-label={monthly.map((m) => `${monthShort(m.month)} ${usd(m.won_revenue)}`).join(", ")}
      >
        <ResponsiveContainer>
          <AreaChart data={monthly} margin={{ top: 16, right: 20, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--stage-negotiation)" stopOpacity={0.28} />
                <stop offset="1" stopColor="var(--stage-negotiation)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="month" tickFormatter={monthShort} interval={0} height={28} tickMargin={6} {...AXIS} />
            <YAxis tickFormatter={usdShort} width={56} tickMargin={4} tickCount={4} {...AXIS} />
            <Tooltip
              cursor={{ stroke: "var(--mist)" }}
              content={({ active, payload }) => {
                const month = payload?.[0]?.payload as Month | undefined;
                return active && month ? (
                  <ChartTooltip title={monthFull(month.month)}>{usd(month.won_revenue)}</ChartTooltip>
                ) : null;
              }}
            />
            <Area
              dataKey="won_revenue"
              type="linear"
              stroke="var(--stage-negotiation)"
              strokeWidth={2.6}
              strokeLinejoin="round"
              fill="url(#revenue-fill)"
              fillOpacity={1}
              // This month's dot is larger
              dot={({ cx, cy, index }) => (
                <Dot
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={index === monthly.length - 1 ? 5 : 3.2}
                  fill="var(--panel)"
                  stroke="var(--stage-negotiation)"
                  strokeWidth={2.2}
                />
              )}
              activeDot={{ r: 5.5, fill: "var(--panel)", stroke: "var(--stage-negotiation)", strokeWidth: 2.5 }}
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
