import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { STAGES, stageInfo, stageOrder } from "./stages";

test("six stages in order, with their usual probabilities", () => {
  expect(STAGES.map((s) => [s.name, s.probability, s.open])).toEqual([
    ["New", 10, true],
    ["Qualified", 25, true],
    ["Proposal", 50, true],
    ["Negotiation", 75, true],
    ["Won", 100, false],
    ["Lost", 0, false],
  ]);
  expect(stageOrder("negotiation")).toBe(3);
  expect(stageInfo("lost").name).toBe("Lost");
});

test("the text on every stage's fill has a contrast of at least 4.5:1", () => {
  const css = readFileSync("src/styles/tokens.css", "utf8");
  const value = (name: string): string => {
    const found = css.match(new RegExp(`${name}:\\s*([^;]+);`))![1].trim();
    return found.startsWith("var(") ? value(found.slice(4, -1)) : found;
  };
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const { fill, on } of STAGES) {
    const [a, b] = [fill, on].map((v) => luminance(value(v.slice(4, -1)))).sort((x, y) => y - x);
    expect((a + 0.05) / (b + 0.05), fill).toBeGreaterThanOrEqual(4.5);
  }
});
