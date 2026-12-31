import type { ContactStatus, Stage } from "../api/client";
import { stageInfo } from "../lib/stages";
import styles from "./Badge.module.css";

export function StageBadge({ stage }: { stage: Stage }) {
  const { name, mark, text } = stageInfo(stage);
  return <Pill name={name} color={mark} text={text} />;
}

const STATUS: Record<ContactStatus, { name: string; color: string; text: string }> = {
  lead: { name: "Lead", color: "var(--cerulean)", text: "var(--cerulean-text)" },
  qualified: { name: "Qualified", color: "var(--marigold)", text: "var(--marigold-text)" },
  customer: { name: "Customer", color: "var(--sea)", text: "var(--sea-text)" },
};

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <Pill {...STATUS[status]} />;
}

function Pill({ name, color, text }: { name: string; color: string; text: string }) {
  return (
    <span
      className={styles.pill}
      style={{ background: `color-mix(in srgb, ${color} 15%, var(--tint-base))`, color: text }}
    >
      {name}
    </span>
  );
}
