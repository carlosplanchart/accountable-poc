import { z } from "zod";

/** What the forms share: every input holds text, and is turned into a value on saving. */
export const requiredText = (message: string) => z.string().trim().min(1, message);

/** "48,500" or "$48,500.50" as a number, or null if it isn't an amount of 0 or more. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  return /^\d{1,10}(\.\d{1,2})?$/.test(clean) ? Number(clean) : null;
}

export const idOrNull = (text: string): number | null => (text ? Number(text) : null);
