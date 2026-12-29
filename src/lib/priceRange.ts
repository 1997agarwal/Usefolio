// Cuts a weekly price series down to the last 1, 6 or 12 months (or 5 years), and says when the data is too short.

export type PriceRange = "1m" | "6m" | "12m" | "5y";

export const PRICE_RANGES: { id: PriceRange; label: string; days: number }[] = [
  { id: "1m", label: "1M", days: 35 }, // about five weekly closes
  { id: "6m", label: "6M", days: 185 },
  { id: "12m", label: "12M", days: 365 },
  { id: "5y", label: "5Y", days: 1825 },
];

// How much shorter than the range the history may be before we call it partial.
// For 12M this is 330 days, the same limit the app already uses for its 12-month change.
const SLACK_DAYS = 35;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface PriceSlice<T> {
  points: T[];
  partial: boolean; // true when the data covers clearly less than the range asked for
}

function dayNumber(date: string): number {
  // Dates are "YYYY-MM-DD". Reading them as UTC keeps day counts exact in every time zone.
  return Math.round(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY_MS);
}

// `points` must be oldest first, as in fundamentals.json and commodities.json.
export function slicePriceRange<T extends { date: string }>(points: T[] | null | undefined, range: PriceRange): PriceSlice<T> {
  const all = (points ?? []).filter((p) => Number.isFinite(dayNumber(p.date)));
  const days = PRICE_RANGES.find((r) => r.id === range)?.days ?? 365;
  if (all.length === 0) return { points: [], partial: range !== "1m" };

  const latest = dayNumber(all[all.length - 1].date);
  const cutoff = latest - days;
  const inRange = all.filter((p) => dayNumber(p.date) >= cutoff);
  const span = latest - dayNumber(all[0].date);
  const partial = range !== "1m" && span < days - SLACK_DAYS;
  return { points: inRange.length > 0 ? inRange : all.slice(-1), partial };
}

// First-to-last % change of a slice. Null when the slice is partial, so a short history is never
// shown as a full 6- or 12-month change.
export function rangePctChange(slice: PriceSlice<{ close: number }>): number | null {
  const { points, partial } = slice;
  if (partial || points.length < 2) return null;
  const first = points[0].close;
  const last = points[points.length - 1].close;
  if (!Number.isFinite(first) || !Number.isFinite(last) || first === 0) return null;
  return ((last - first) / first) * 100;
}
