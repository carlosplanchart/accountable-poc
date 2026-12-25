/** Money is always shown with its currency, in whole dollars: $48,500. */
export function usd(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

/** A short form for tight places: $48.5k, $1.2M. */
export function usdShort(amount: number): string {
  // Rounded before dividing, so that $9,350 is $9.4k and not $9.3k.
  if (amount >= 999_950) return `$${Math.round(amount / 10_000) / 100}M`;
  if (amount >= 1_000) return `$${Math.round(amount / 100) / 10}k`;
  return usd(amount);
}

/** For large figures: in full up to a million dollars, then the short form. */
export function usdFigure(amount: number): string {
  return amount >= 1_000_000 ? usdShort(amount) : usd(amount);
}
