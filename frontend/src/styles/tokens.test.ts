import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Vitest empties a stylesheet that is imported.
const css = readFileSync("src/styles/tokens.css", "utf8");

type Tokens = Record<string, string>;
/** Red, green and blue from 0 to 255, and opacity from 0 to 1 */
type Color = [number, number, number, number];

const declarations = (block: string): Tokens =>
  Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));

const [lightCss, darkCss] = css.split(':root[data-mode="dark"]');
const light = declarations(lightCss);
const modes = { light, dark: { ...light, ...declarations(darkCss) } };

/** Reads the kinds of color that tokens.css and the components use. */
function parse(value: string, tokens: Tokens): Color {
  if (value === "transparent") return [0, 0, 0, 0];
  const variable = value.match(/^var\((--[\w-]+)\)$/);
  if (variable) return parse(tokens[variable[1]], tokens);
  const hex = value.match(/^#(..)(..)(..)$/);
  if (hex) return [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16), 1];
  const rgba = value.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  if (rgba) return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4])];
  const mix = value.match(/^color-mix\(in srgb, (.+) (\d+)%, (.+)\)$/);
  if (mix) {
    const [red, green, blue] = parse(mix[1], tokens);
    return over([red, green, blue, Number(mix[2]) / 100], parse(mix[3], tokens));
  }
  throw new Error(`Can't read the color ${value}`);
}

function over([red, green, blue, opacity]: Color, below: Color): Color {
  const blend = (top: number, bottom: number) => top * opacity + bottom * (1 - opacity);
  return [blend(red, below[0]), blend(green, below[1]), blend(blue, below[2]), 1];
}

function luminance([red, green, blue]: Color) {
  const [r, g, b] = [red, green, blue]
    .map((channel) => channel / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast of text on layers of color, listed from the top one down. */
function contrast(tokens: Tokens, text: string, layers: string[]) {
  const background = layers.map((layer) => parse(layer, tokens)).reduceRight((below, top) => over(top, below));
  const [darker, lighter] = [luminance(parse(text, tokens)), luminance(background)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXTS = ["ink", "ink-muted", "sea-text", "marigold-text", "coral-text", "cerulean-text", "raspberry-text"];
const STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
const tint = (color: string, percent: number) => `color-mix(in srgb, var(--${color}) ${percent}%, var(--tint-base))`;

/** Each text token, and the layers it's read on. */
const PAIRS: [text: string, ...layers: string[]][] = [
  ...TEXTS.flatMap((text): [string, string][] => [
    [text, "var(--bg)"],
    [text, "var(--panel)"],
  ]),
  // Badges
  ...STAGES.map((stage): [string, string] => [`stage-${stage}-text`, tint(`stage-${stage}`, 15)]),
  // Key figures
  ...["ink", "ink-muted", "sea-text"].map((text): [string, string] => [text, tint("sea", 10)]),
  // Activity icons
  ["marigold-text", tint("marigold", 24)],
  ["cerulean-text", tint("cerulean", 12)],
  ["coral-text", tint("coral", 18)],
  ["sea-text", tint("sea", 18)],
  // Follow-ups
  ...["ink", "cerulean-text", "raspberry-text"].map((text): [string, string] => [text, tint("raspberry", 8)]),
  ["raspberry-text", tint("raspberry", 9)],
  // Pipeline cards, and the button under them
  ...["ink", "ink-muted", "raspberry-text"].map((text): [string, string] => [text, "var(--late-card)"]),
  ...["ink", "ink-muted"].map((text): [string, string, string] => [text, "var(--quiet-card)", "var(--bg)"]),
  ["ink-muted", "var(--faint)", "var(--bg)"],
  ["ink", "var(--hover)", "var(--bg)"],
  // Table rows under the pointer, and quiet buttons
  ...["ink", "ink-muted", "cerulean-text", "raspberry-text"].map((text): [string, string, string] => [
    text,
    "var(--hover-row)",
    "var(--panel)",
  ]),
  ["ink", "var(--quiet)", "var(--panel)"],
  ["ink", "var(--hover-button)", "var(--quiet)", "var(--panel)"],
  // Bright fills: stage headings, their count pills and the Save button
  ...STAGES.map((stage): [string, string] => [`stage-${stage}-on`, `var(--stage-${stage}-fill)`]),
  ...STAGES.map((stage): [string, string, string] => ["midnight", "var(--count-pill)", `var(--stage-${stage}-fill)`]),
  ["midnight", "var(--sea)"],
  // The "Late" pill, messages, tooltips and the rail
  ["white", "var(--alert-fill)"],
  ["white", "var(--midnight)"],
  ["mist", "var(--midnight)"],
  ["mist", "var(--rail-hover)", "var(--rail)"],
  ["rail-current", "var(--rail-current-tint)", "var(--rail)"],
];

describe.each(Object.entries(modes))("text in %s mode reaches 4.5:1", (_mode, tokens) => {
  it.each(PAIRS)("%s on %s %s %s", (text, ...layers) => {
    expect(contrast(tokens, `var(--${text})`, layers)).toBeGreaterThanOrEqual(4.5);
  });
});
