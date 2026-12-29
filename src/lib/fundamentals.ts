// Reads the file written by scripts/fetch_fundamentals.py.

export interface StockFundamentals {
  ticker: string;
  name?: string | null;
  price?: number | null;
  reportedCurrency?: string | null;
  fxRateToInr?: number | null;
  marketCapCrore?: number | null;
  peRatio?: number | null;
  operatingCashCrore?: Record<string, number>; // cash from running the business, by year
  dividendLast12m?: number | null; // rupees per share
  lastSplit?: { date: string; ratio: number } | null; // bonus issue or split; the source does not say which
  nextResults?: { date: string; estimate: boolean } | null;
  website?: string | null;
  profitLast12mCrore?: number | null; // can differ a lot from the last full year
  priceToSales?: number | null;
  priceToBook?: number | null;
  leaseShareOfDebt?: number | null; // 0 to 1: how much of the debt is long-term rent
  fiscalYearEnd?: string | null; // last day of the newest year in revenueCrore and netIncomeCrore
  debtToEquity?: number | null;
  debtToEquitySource?: string | null;
  returnOnEquity?: number | null;
  profitMargin?: number | null;
  netIncomeCrore?: Record<string, number>;
  revenueCrore?: Record<string, number>;
  priceHistory?: { date: string; close: number }[]; // weekly closes, last 12 months, in rupees
  asOf?: string | null; // when this company was last fetched; older than generatedAt if a refresh failed for it
  error?: string | null;
}

export interface FundamentalsFile {
  generatedAt: string;
  currency: string;
  unitNote: string;
  source: string;
  has5y?: boolean; // true once scripts/fetch_fundamentals.py has written public/data/history5y.json
  niftyHistory?: { date: string; close: number }[]; // optional ^NSEI weekly closes for comparison
  stocks: Record<string, StockFundamentals>;
}

export interface History5yFile {
  generatedAt: string;
  source: string;
  demerged?: Record<string, string>; // ticker -> the week it split in two; older prices are left out
  series: Record<string, { date: string; close: number }[]>;
}

let history5yCache: Promise<History5yFile | null> | null = null;

// Lazy-loaded only when a user opens the 5Y chart view, so initial page load stays small.
export function loadHistory5y(): Promise<History5yFile | null> {
  if (!history5yCache) {
    history5yCache = fetch(`${import.meta.env.BASE_URL}data/history5y.json`)
      .then((res) => (res.ok ? (res.json() as Promise<History5yFile>) : null))
      .catch(() => null)
      .then((file) => {
        if (!file) history5yCache = null; // so tapping 5Y again tries again
        return file;
      });
  }
  return history5yCache;
}

export async function loadFundamentals(): Promise<FundamentalsFile | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/fundamentals.json`);
    if (!res.ok) return null;
    return (await res.json()) as FundamentalsFile;
  } catch {
    return null;
  }
}

export function median(values: number[]): number | null {
  const nums = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (nums.length === 0) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
}

export function formatCrore(value: number | null | undefined): string {
  if (value == null) return "not available";
  const abs = Math.abs(value);
  let text: string;
  if (abs >= 100000) text = `₹${(abs / 100000).toFixed(2)} lakh crore`;
  else if (abs >= 1000) text = `₹${(abs / 1000).toFixed(1)}k crore`;
  else text = `₹${abs.toFixed(0)} crore`;
  // A loss gets a leading minus sign (−), never "₹-4154". A tiny loss that rounds to ₹0 gets no sign.
  return value < 0 && text !== "₹0 crore" ? `−${text}` : text;
}

export function formatRatio(value: number | null | undefined, digits = 2): string {
  return value == null ? "not available" : value.toFixed(digits);
}

export function formatPercent(value: number | null | undefined): string {
  return value == null ? "not available" : `${(value * 100).toFixed(1)}%`;
}

// A negative debt-to-equity means the owners' equity is negative, so the ratio says nothing useful.
export function debtShort(value: number | null | undefined): string {
  if (value == null) return "n/a";
  if (value < 0) return "not meaningful";
  return value.toFixed(2);
}

// Banks, insurers and lenders in brands.ts or competitors.ts. An explicit list, never a guess from the name.
export const FINANCIAL_TICKERS: ReadonlySet<string> = new Set([
  // Banks
  "AXISBANK", "BANKBARODA", "HDFCBANK", "ICICIBANK", "INDUSINDBK", "KOTAKBANK", "SBIN",
  // Insurers
  "HDFCLIFE", "ICICIGI", "ICICILIFE", "LICI", "NIVABUPA", "SBILIFE", "STARHEALTH",
  // Lenders and cards
  "BAJAJFINSV", "BAJFINANCE", "SBICARD", "SHRIRAMFIN",
]);

export function isFinancial(ticker: string): boolean {
  return FINANCIAL_TICKERS.has(ticker);
}

// Industries where profit rises and falls with prices or demand. An explicit list, never a guess.
// Paint and food companies are left out: their costs move, but their sales are steadier.
const CYCLES: { tickers: string[]; why: string }[] = [
  { tickers: ["IOC", "BPCL", "HINDPETRO"], why: "Oil refining profit rises and falls with crude and fuel prices" },
  { tickers: ["MARUTI", "HYUNDAI", "TMPV", "HEROMOTOCO", "BAJAJ-AUTO", "TVSMOTOR"], why: "Vehicle sales come in good and bad spells" },
  { tickers: ["INDIGO"], why: "Airline profit swings with fuel prices, the rupee and travel demand" },
  { tickers: ["INDHOTEL", "PRISMOYO", "EIHOTEL", "ITCHOTELS"], why: "Hotel profit swings with travel demand and room prices" },
];
export const CYCLICAL_TICKERS = CYCLES.flatMap((c) => c.tickers);

// "Mar 2026" for the newest full year. Falls back to the plain year when the month is unknown.
// Pass a year for a number that may be older than the newest year: Yahoo sometimes has sales but not profit yet.
export function yearEndLabel(data?: StockFundamentals, year?: string): string | null {
  const newestEnd = data?.fiscalYearEnd;
  if (!newestEnd) return null;
  const end = year ? newestEnd.replace(/^\d{4}/, year) : newestEnd;
  return new Date(`${end}T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function madeLoss(data?: StockFundamentals): boolean {
  return data?.profitLast12mCrore != null && data.profitLast12mCrore < 0;
}

// Debt-to-equity is not shown for banks, insurers and lenders: it leaves out most of what they owe.
export function debtFor(ticker: string, data?: StockFundamentals): string {
  return isFinancial(ticker) ? "not used" : debtShort(data?.debtToEquity);
}

const newest = (byYear?: Record<string, number>) => Object.entries(byYear ?? {}).sort(([a], [b]) => a.localeCompare(b));

const PE_GAP = 1.4; // the two P/E figures must differ by this much before we point it out

// P/E uses the last 12 months. The yearly charts use full years. Say so when that changes the picture.
function periodNote(data: StockFundamentals): string | null {
  const [year, profit] = newest(data.netIncomeCrore).pop() ?? [];
  if (!year || profit == null || data.profitLast12mCrore == null) return null;
  const end = yearEndLabel(data, year) ?? year;
  const last12 = formatCrore(data.profitLast12mCrore);
  if (data.profitLast12mCrore < 0) {
    return profit > 0 ? `The company lost ${last12.replace("−", "")} in the last 12 months, but made ${formatCrore(profit)} in the full year to ${end}. The yearly chart does not show the recent loss yet.` : null;
  }
  if (data.peRatio == null || data.marketCapCrore == null || profit <= 0) return null;
  const yearPe = data.marketCapCrore / profit;
  if (Math.max(yearPe / data.peRatio, data.peRatio / yearPe) < PE_GAP) return null;
  return `P/E here uses profit from the last 12 months (${last12}). On the full year to ${end} (${formatCrore(profit)}) it would be about ${yearPe.toFixed(yearPe < 10 ? 1 : 0)}. Profit has changed a lot since then, so don't rely on either number alone.`;
}

// Plain-language warnings that stop a beginner trusting a misleading number.
export function cautionsFor(data?: StockFundamentals, ticker?: string): string[] {
  if (!data) return [];
  const out: string[] = [];
  if (data.debtToEquity != null && data.debtToEquity < 0) {
    out.push(
      "The company's owners' equity is negative (its debts are larger than what it owns), so the debt-to-equity ratio is not meaningful here.",
    );
    if (data.returnOnEquity != null) {
      out.push("Because the owners' equity is negative, return on equity can be misleading here.");
    }
  }
  if (ticker && isFinancial(ticker)) {
    out.push(
      "Banks, insurers and lenders work with other people's money, and debt-to-equity leaves most of it out (such as customer deposits). So we show price-to-book instead.",
    );
  }
  if (!(ticker && isFinancial(ticker)) && data.debtToEquity != null && data.debtToEquity >= 1 && (data.leaseShareOfDebt ?? 0) >= 0.5) {
    const share = data.leaseShareOfDebt!;
    out.push(
      `About ${Math.round(share * 100)}% of this company's debt is long-term rent, such as for shops or planes, not loans. Without it, debt-to-equity would be about ${(data.debtToEquity * (1 - share)).toFixed(2)}. The rent still has to be paid.`,
    );
  }
  if (madeLoss(data)) {
    const sales = newest(data.revenueCrore);
    const [before, now] = [sales[sales.length - 2]?.[1], sales[sales.length - 1]?.[1]];
    const growth = before && now ? Math.round((now / before - 1) * 100) : null;
    const salesText = growth == null ? "" : ` Sales ${growth >= 0 ? "grew" : "fell"} ${Math.abs(growth)}% in the last full year.${growth > 0 ? " Sales growth does not mean profit will follow." : ""}`;
    out.push(`There is no P/E because the company made a loss in the last 12 months, so we show price-to-sales instead.${salesText}`);
  }
  const period = periodNote(data);
  if (period) out.push(period);
  const cycle = CYCLES.find((c) => ticker && c.tickers.includes(ticker));
  if (cycle) {
    out.push(`${cycle.why}. In businesses like this, P/E can look lowest just when profit is at its highest, so look at several years.`);
  }
  const years = data.netIncomeCrore ? Object.keys(data.netIncomeCrore).sort() : [];
  if (years.length >= 2) {
    const prev = data.netIncomeCrore![years[years.length - 2]];
    const latest = data.netIncomeCrore![years[years.length - 1]];
    if (prev > 0 && latest < 0) {
      out.push("The company moved from a profit to a loss in the latest full year. Look for the reason before reading anything else into the numbers.");
    } else if (prev > 0 && Math.abs((latest - prev) / prev) > 0.5) {
      const pct = Math.round(((latest - prev) / prev) * 100);
      out.push(
        `Yearly profit changed by ${pct > 0 ? "+" : ""}${pct}% in the latest year. One-off gains or losses can make the P/E look unusually low or high, so read the profit trend too.`,
      );
    } else if (prev <= 0 && latest > 0) {
      out.push(
        "The company moved from a loss to a profit in the latest year. Right after a turnaround like this, the P/E can look unusual, so read the profit trend too.",
      );
    }
  }
  if (data.peRatio != null && data.peRatio < 5) {
    out.push("A P/E this low often means profit was boosted by a one-off item, or the market doubts that profit will last.");
  }
  if (data.peRatio != null && data.peRatio > 100) {
    out.push(
      "A P/E this high means investors expect profit to grow a lot in future, or current profit is small compared with the share price. Be careful: the stock can fall hard if that growth does not come.",
    );
  }
  return out;
}
