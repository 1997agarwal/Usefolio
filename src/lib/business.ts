import { formatCrore, isFinancial, type StockFundamentals } from "./fundamentals";

// Plain-language growth, cash and share-count facts, worked out from fundamentals.json. Describes, never judges.

const LONGEST_SPAN = 5;

// Newest run of years with no gap. A company that changed its year end (Nestle) has a gap, and growth across it would be wrong.
function unbroken(byYear: Record<string, number> | undefined): [number, number][] {
  const all = Object.entries(byYear ?? {}).map(([y, v]) => [Number(y), v] as [number, number]).sort((a, b) => a[0] - b[0]);
  let start = all.length - 1;
  while (start > 0 && all[start][0] - all[start - 1][0] === 1 && all.length - start <= LONGEST_SPAN) start--;
  return all.slice(Math.max(0, start));
}

export interface Growth {
  years: number;
  text: string;
}

export function growthOf(byYear?: Record<string, number>): Growth | null {
  const run = unbroken(byYear);
  const years = run.length - 1;
  if (years < 2) return null;
  const [first, last] = [run[0][1], run[run.length - 1][1]];
  if (first <= 0 && last > 0) return { years, text: "went from a loss to a profit" };
  if (first > 0 && last <= 0) return { years, text: "went from a profit to a loss" };
  if (first <= 0) return { years, text: "a loss in both the first and last year" };
  const rate = (Math.pow(last / first, 1 / years) - 1) * 100;
  // A big yearly rate usually means a very weak first year, so show the amounts instead.
  if (rate > 40) return { years, text: `rose from ${formatCrore(first)} to ${formatCrore(last)}` };
  if (Math.abs(rate) < 0.5) return { years, text: "about flat" };
  return { years, text: `${rate > 0 ? "grew" : "fell"} about ${Math.abs(rate).toFixed(0)}% a year` };
}

// Payment companies hold customers' money for a day or two, which swings this number like a bank's.
const HOLDS_CUSTOMER_MONEY = new Set(["PAYTM"]);

export function cashCheck(ticker: string, data?: StockFundamentals): string | null {
  if (!data || isFinancial(ticker) || HOLDS_CUSTOMER_MONEY.has(ticker)) return null;
  const both = Object.fromEntries(Object.entries(data.operatingCashCrore ?? {}).filter(([y]) => data.netIncomeCrore?.[y] != null));
  const years = unbroken(both).map(([y]) => String(y));
  if (years.length < 2) return null;
  const sum = (of: Record<string, number> | undefined) => years.reduce((t, y) => t + (of?.[y] ?? 0), 0);
  const profit = sum(data.netIncomeCrore);
  const cash = sum(data.operatingCashCrore);
  const over = `Over ${years.length} years (${years[0]} to ${years[years.length - 1]})`;
  const amount = (v: number) => formatCrore(Math.abs(v));
  if (profit <= 0) {
    return `${over}, the company lost ${amount(profit)} in total. Running the business ${cash < 0 ? "used up" : "brought in"} ${amount(cash)} of cash.`;
  }
  if (cash < 0) return `${over}, it reported ${amount(profit)} of profit, but running the business used up ${amount(cash)} of cash. Look for the reason.`;
  const per100 = Math.round((cash / profit) * 100);
  const far = "Cash is far above profit when a company has large costs that take no cash that year, such as wear and tear on equipment, or long-term rent.";
  // When profit is close to zero, "for every ₹100" gives a huge number that means little.
  if (per100 > 300) return `${over}, it made ${amount(profit)} of profit, and ${amount(cash)} came in as cash. ${far}`;
  const meaning =
    per100 < 70
      ? "Part of the profit has not arrived as cash. It can be tied up in stock or in bills customers have not paid yet."
      : per100 < 90
        ? "So most of the profit is showing up as cash."
        : per100 <= 200
          ? "So the profit is showing up as cash."
          : far;
  return `${over}, for every ₹100 of profit, about ₹${per100} came in as cash. ${meaning}`;
}

// 2 -> "each share became 2". 1.5 -> "every 2 shares became 3".
export function splitText(ratio: number): string | null {
  if (!(ratio > 1)) return null;
  for (let from = 1; from <= 10; from++) {
    const to = ratio * from;
    if (Math.abs(to - Math.round(to)) < 0.001) return from === 1 ? `each share became ${Math.round(to)}` : `every ${from} shares became ${Math.round(to)}`;
  }
  return null; // an odd ratio is usually a business split-off, not a bonus or a split
}

export const nseLink = (ticker: string) => `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(ticker)}`;
