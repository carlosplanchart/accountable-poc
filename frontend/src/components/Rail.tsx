import { Building2, CircleDollarSign, LayoutDashboard, SquareKanban, Users } from "lucide-react";
import { NavLink } from "react-router";
import styles from "./Rail.module.css";

const SECTIONS = [
  { to: "/", name: "Dashboard", Icon: LayoutDashboard },
  { to: "/organizations", name: "Organizations", Icon: Building2 },
  { to: "/contacts", name: "Contacts", Icon: Users },
  { to: "/deals", name: "Deals", Icon: CircleDollarSign },
  { to: "/pipeline", name: "Pipeline", Icon: SquareKanban },
];

export function Rail() {
  return (
    <nav className={styles.rail} aria-label="Sections">
      <div className={styles.inner}>
        <div className={styles.mark} aria-hidden>
          A
        </div>
        {SECTIONS.map(({ to, name, Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} className={styles.item}>
            <Icon size={20} strokeWidth={1.8} aria-hidden />
            {name}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
