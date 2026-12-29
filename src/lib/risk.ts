// Plain-language price and risk helpers. Pure functions: no React, no advice, no scores (AGENTS.md §1).
// Missing or too-short data returns null, never zero.

import { rangePctChange, slicePriceRange, type PriceRange } from "./priceRange";

export interface DatedClose {
  date: string;
  close: number;
}

export interface Drawdown {
  dropPct: number; // negative percentage, e.g. -28.4
  peakDate: string;
  peakClose: number;
  troughDate: string;
  troughClose: number;
}

// Largest peak-to-trough fall in an oldest-first price series.
export function maxDrawdown(points: DatedClose[] | null | undefined): Drawdown | null {
  const valid = (points ?? []).filter((p) => Number.isFinite(p.close) && p.close > 0);
  if (valid.length < 2) return null;

  let peak = valid[0];
  let worst: Drawdown = {
    dropPct: 0,
    peakDate: peak.date,
    peakClose: peak.close,
    troughDate: peak.date,
    troughClose: peak.close,
  };

  for (const p of valid) {
    if (p.close > peak.close) {
      peak = p;
      continue;
    }
    const dropPct = ((p.close - peak.close) / peak.close) * 100;
    if (dropPct < worst.dropPct) {
      worst = {
        dropPct,
        peakDate: peak.date,
        peakClose: peak.close,
        troughDate: p.date,
        troughClose: p.close,
      };
    }
  }
  return worst;
}

export interface SizeBand {
  label: "Large company" | "Mid-sized company" | "Smaller company";
  note: string;
}

// AMFI's lines between large, mid and small companies for the six months to June 2026, in crore.
// AMFI ranks companies by their six-month average, so ours is only a rough match. Update every January and July.
const LARGE_FROM = 106000;
const MID_FROM = 33664;

export function sizeBand(marketCapCrore: number | null | undefined): SizeBand | null {
  if (marketCapCrore == null || !Number.isFinite(marketCapCrore) || marketCapCrore <= 0) return null;
  if (marketCapCrore >= LARGE_FROM) {
    return {
      label: "Large company",
      note: "Big, widely followed businesses usually swing less wildly than smaller ones and are easier to buy or sell at the shown price.",
    };
  }
  if (marketCapCrore >= MID_FROM) {
    return {
      label: "Mid-sized company",
      note: "Share prices of mid-sized companies tend to swing further than those of the largest ones, and fewer people follow them closely.",
    };
  }
  return {
    label: "Smaller company",
    note: "Smaller companies can move sharply on a single quarter's news, and large orders can be harder to trade smoothly.",
  };
}

export interface ImpliedGrowth {
  pe: number;
  targetPe: number;
  years: number;
  multiple: number;
  annualPct: number;
}

// Simple arithmetic: if a P/E above `targetPe` settled down to `targetPe` over `years`
// without the share price falling, how much would yearly profit need to grow?
export function impliedGrowth(
  peRatio: number | null | undefined,
  targetPe = 20,
  years = 5,
): ImpliedGrowth | null {
  if (peRatio == null || !Number.isFinite(peRatio) || peRatio <= 25 || targetPe <= 0 || years <= 0) {
    return null;
  }
  const multiple = peRatio / targetPe;
  const annualPct = (Math.pow(multiple, 1 / years) - 1) * 100;
  return { pe: peRatio, targetPe, years, multiple, annualPct };
}

export interface BenchmarkCompare {
  stockPct: number;
  benchmarkPct: number;
  diffPct: number;
  startDate: string;
  endDate: string;
}

const DAY_MS = 86_400_000;
const toDay = (date: string) => Math.round(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY_MS);

// Compare a stock's percentage change with a benchmark index (Nifty 50) over the same period.
// Returns null if either series is too short or does not overlap closely enough.
export function benchmarkCompare(
  stockPoints: DatedClose[] | null | undefined,
  benchmarkPoints: DatedClose[] | null | undefined,
  range: PriceRange = "12m",
): BenchmarkCompare | null {
  const stockSlice = slicePriceRange(stockPoints, range);
  const benchSlice = slicePriceRange(benchmarkPoints, range);
  const stockPct = rangePctChange(stockSlice);
  const benchPct = rangePctChange(benchSlice);
  if (stockPct == null || benchPct == null) return null;

  const sStart = toDay(stockSlice.points[0].date);
  const sEnd = toDay(stockSlice.points[stockSlice.points.length - 1].date);
  const bStart = toDay(benchSlice.points[0].date);
  const bEnd = toDay(benchSlice.points[benchSlice.points.length - 1].date);
  if (Math.abs(sStart - bStart) > 10 || Math.abs(sEnd - bEnd) > 10) return null;

  return {
    stockPct,
    benchmarkPct: benchPct,
    diffPct: stockPct - benchPct,
    startDate: stockSlice.points[0].date,
    endDate: stockSlice.points[stockSlice.points.length - 1].date,
  };
}
