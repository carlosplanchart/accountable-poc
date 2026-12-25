import type { Stage } from "../api/client";

export type StageInfo = {
  key: Stage;
  name: string;
  /** The usual probability. Kept here only so a moved card can update before the server answers. */
  probability: number;
  open: boolean;
  /** For charts, bars and dots */
  mark: string;
  /** For a filled heading or funnel band, and the text on it */
  fill: string;
  on: string;
  /** For text on a light tint */
  text: string;
};

const stage = (key: Stage, name: string, probability: number, open: boolean): StageInfo => ({
  key,
  name,
  probability,
  open,
  mark: `var(--stage-${key})`,
  fill: `var(--stage-${key}-fill)`,
  on: `var(--stage-${key}-on)`,
  text: `var(--stage-${key}-text)`,
});

/** In pipeline order. */
export const STAGES: StageInfo[] = [
  stage("new", "New", 10, true),
  stage("qualified", "Qualified", 25, true),
  stage("proposal", "Proposal", 50, true),
  stage("negotiation", "Negotiation", 75, true),
  stage("won", "Won", 100, false),
  stage("lost", "Lost", 0, false),
];

export const stageInfo = (key: Stage): StageInfo => STAGES.find((s) => s.key === key)!;
export const stageOrder = (key: Stage): number => STAGES.findIndex((s) => s.key === key);
