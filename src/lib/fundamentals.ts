// Reads the file written by scripts/fetch_fundamentals.py.

export interface StockFundamentals {
  ticker: string;
  name?: string | null;
  price?: number | null;
  reportedCurrency?: string | null;
  fxRateToInr?: number | null;
  marketCapCrore?: number | null;
  peRatio?: number | null;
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
  stocks: Record<string, StockFundamentals>;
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
  "HDFCLIFE", "ICICIGI", "ICICIPRULI", "LICI", "NIVABUPA", "SBILIFE", "STARHEALTH",
  // Lenders and cards
  "BAJAJFINSV", "BAJFINANCE", "SBICARD", "SHRIRAMFIN",
]);

export function isFinancial(ticker: string): boolean {
  return FINANCIAL_TICKERS.has(ticker);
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
      "Banks, insurers and lenders borrow money as part of their business, so debt-to-equity works differently here than for other companies.",
    );
  }
  const years = data.netIncomeCrore ? Object.keys(data.netIncomeCrore).sort() : [];
  if (years.length >= 2) {
    const prev = data.netIncomeCrore![years[years.length - 2]];
    const latest = data.netIncomeCrore![years[years.length - 1]];
    if (prev > 0 && Math.abs((latest - prev) / prev) > 0.5) {
      const pct = Math.round(((latest - prev) / prev) * 100);
      out.push(
        `Profit changed by ${pct > 0 ? "+" : ""}${pct}% in the latest year. One-off gains or losses can make the P/E look unusually low or high, so read the profit trend too.`,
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
