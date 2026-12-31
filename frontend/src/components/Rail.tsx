import { DollarSign, LayoutDashboard, Users } from "lucide-react";
import { NavLink } from "react-router";
import { OrganizationsIcon, PipelineIcon } from "./icons";
import { ModeToggle } from "./ModeToggle";
import styles from "./Rail.module.css";

const SECTIONS = [
  { to: "/", name: "Dashboard", Icon: LayoutDashboard },
  { to: "/organizations", name: "Organizations", Icon: OrganizationsIcon },
  { to: "/contacts", name: "Contacts", Icon: Users },
  { to: "/deals", name: "Deals", Icon: DollarSign },
  { to: "/pipeline", name: "Pipeline", Icon: PipelineIcon },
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
        <ModeToggle className={`${styles.item} ${styles.toggle}`} />
      </div>
    </nav>
  );
}
