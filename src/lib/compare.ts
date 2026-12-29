// Side-by-side numbers for companies in one category. Pure functions: no React, no components.
// It only lays numbers out. It never ranks, highlights a "winner" or sorts by a ratio (AGENTS.md section 1).
// Missing values stay "n/a" or "not available", never zero.

import { BRANDS, type Brand, type CategoryId } from "../data/brands";
import { debtFor, formatCrore, formatPercent, isFinancial, madeLoss, type StockFundamentals } from "./fundamentals";
import { rangePctChange, slicePriceRange } from "./priceRange";

// Brands in a category, in the order brands.ts lists them.
export function brandsInCategory(categoryId: CategoryId): Brand[] {
  return BRANDS.filter((b) => b.category === categoryId);
}

export interface CompareRow {
  label: string;
  values: string[]; // one per item, same order as the input
}

function price(v: number | null | undefined): string {
  return v == null || !Number.isFinite(v) ? "n/a" : `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

// Same rule as the rest of the app: under 330 days of history gives no 12-month change.
function twelveMonths(data?: StockFundamentals): string {
  const pct = rangePctChange(slicePriceRange(data?.priceHistory, "12m"));
  return pct == null ? "n/a" : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export function buildCompareRows(items: { ticker: string; data?: StockFundamentals }[]): CompareRow[] {
  const row = (label: string, cell: (d?: StockFundamentals) => string): CompareRow => ({
    label,
    values: items.map((i) => cell(i.data)),
  });
  return [
    row("Share price", (d) => price(d?.price)),
    row("Last 12 months", twelveMonths),
    row("P/E", (d) => (d?.peRatio != null ? d.peRatio.toFixed(1) : "n/a")),
    ...(items.some((i) => madeLoss(i.data)) ? [row("Price-to-sales", (d) => d?.priceToSales?.toFixed(1) ?? "n/a")] : []),
    ...(items.some((i) => isFinancial(i.ticker)) ? [row("Price-to-book", (d) => d?.priceToBook?.toFixed(1) ?? "n/a")] : []),
    { label: "Debt-to-equity", values: items.map((i) => debtFor(i.ticker, i.data)) },
    row("ROE", (d) => formatPercent(d?.returnOnEquity)),
    row("Profit margin", (d) => formatPercent(d?.profitMargin)),
    row("Company size", (d) => formatCrore(d?.marketCapCrore)),
  ];
}
