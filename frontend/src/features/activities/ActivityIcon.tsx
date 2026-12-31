import { ArrowRight, Mail, Phone } from "lucide-react";
import type { Activity } from "../../api/client";
import { NoteIcon } from "../../components/icons";
import styles from "./Timeline.module.css";

const TYPES = {
  note: { name: "Note", Icon: NoteIcon, color: "--marigold", tint: 24 },
  call: { name: "Call", Icon: Phone, color: "--cerulean", tint: 12 },
  email: { name: "Email", Icon: Mail, color: "--coral", tint: 18 },
  stage_change: { name: "Stage change", Icon: ArrowRight, color: "--sea", tint: 18 },
};

export const activityTypeName = (type: Activity["type"]) => TYPES[type].name;

/** A round icon in the color of the activity's type. */
export function ActivityIcon({ type }: { type: Activity["type"] }) {
  const { name, Icon, color, tint } = TYPES[type];
  return (
    <span
      className={styles.icon}
      style={{
        background: `color-mix(in srgb, var(${color}) ${tint}%, var(--tint-base))`,
        color: `var(${color}-text)`,
      }}
      title={name}
    >
      <Icon size={14} strokeWidth={2} aria-label={name} />
    </span>
  );
}
