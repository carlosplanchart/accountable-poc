import { ArrowRight, Mail, Phone, StickyNote } from "lucide-react";
import type { Activity } from "../../api/client";
import styles from "./Timeline.module.css";

const TYPES = {
  note: { name: "Note", Icon: StickyNote, color: "--marigold" },
  call: { name: "Call", Icon: Phone, color: "--cerulean" },
  email: { name: "Email", Icon: Mail, color: "--coral" },
  stage_change: { name: "Stage change", Icon: ArrowRight, color: "--sea" },
};

export const activityTypeName = (type: Activity["type"]) => TYPES[type].name;

/** A round icon in the color of the activity's type. */
export function ActivityIcon({ type }: { type: Activity["type"] }) {
  const { name, Icon, color } = TYPES[type];
  return (
    <span
      className={styles.icon}
      style={{ background: `color-mix(in srgb, var(${color}) 18%, white)`, color: `var(${color}-text)` }}
      title={name}
    >
      <Icon size={14} strokeWidth={2} aria-label={name} />
    </span>
  );
}
