import { format } from "date-fns";
import type { DashboardData } from "../../api/client";
import styles from "./Dashboard.module.css";

function hello(hour: number): string {
  if (hour < 12) return "Good morning.";
  return hour < 18 ? "Good afternoon." : "Good evening.";
}

/** The date, and one line that says what matters most. The backend picks the sentence (R-DASH-8). */
export function Greeting({ greeting }: { greeting: DashboardData["greeting"] }) {
  const now = new Date();
  const [before, after] = greeting.text.split(greeting.highlight);
  return (
    <div>
      <div className="eyebrow">{format(now, "EEEE, d MMMM yyyy")}</div>
      <h1 className={styles.greeting}>
        {hello(now.getHours())} {before}
        <em>{greeting.highlight}</em>
        {after}
      </h1>
    </div>
  );
}
