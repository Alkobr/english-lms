/**
 * Money is always handled as integer minor units (agorot for ILS).
 * Never use floating point arithmetic for amounts.
 */

export type MinorUnits = number;

const AMOUNT_PATTERN = /^\s*(\d{1,12})(?:[.,](\d{1,2}))?\s*$/;

/** Parses user input such as "650", "650.5" or "650,50" into minor units. Returns null if invalid. */
export function parseAmountToMinor(input: string): MinorUnits | null {
  const match = AMOUNT_PATTERN.exec(input);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const minor = whole * 100 + fraction;
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Formats minor units for display, e.g. 65050 -> "₪650.50" (Western digits in both languages). */
export function formatMinor(minor: MinorUnits, locale: string, currency = "ILS"): string {
  if (!Number.isSafeInteger(minor)) throw new TypeError("Amount must be an integer number of minor units");
  const negative = minor < 0;
  const abs = Math.abs(minor);
  const whole = Math.trunc(abs / 100);
  const fraction = abs % 100;
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    numberingSystem: "latn",
    minimumFractionDigits: fraction === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  // Build the value from integer parts so no float rounding can occur in our code.
  const value = Number(`${whole}.${String(fraction).padStart(2, "0")}`);
  return formatter.format(negative ? -value : value);
}
