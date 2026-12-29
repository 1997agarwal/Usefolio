// Small pieces shared by the feed and the company story.
import type { CSSProperties } from "react";
import type { Brand } from "../data/brands";
import type { StockFundamentals } from "../lib/fundamentals";

export type PricePoint = { date: string; close: number };

export function hueFor(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

const MIN_DAYS = 330; // shorter histories (new listings, renamed tickers) must not be shown as a 12-month change

// Percent change over the last 12 months, or null when the history does not cover them.
export function pctChange(data?: Pick<StockFundamentals, "priceHistory">): number | null {
  const pts = data?.priceHistory ?? [];
  if (pts.length < 2 || pts[0].close === 0) return null;
  const days = (Date.parse(pts[pts.length - 1].date) - Date.parse(pts[0].date)) / 86_400_000;
  if (days < MIN_DAYS) return null;
  return ((pts[pts.length - 1].close - pts[0].close) / pts[0].close) * 100;
}

export function fmtPct(v: number | null): string {
  return v == null ? "n/a" : `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}

export function fmtPrice(v: number | null | undefined): string {
  return v == null ? "n/a" : `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function toneOf(v: number | null): string {
  return v == null ? "" : v >= 0 ? "up" : "down";
}

export function brandShort(brand: Brand): string {
  return brand.brand.split(",")[0].replace(/\s*\(.*?\)/g, "");
}

// "Colgate is from Colgate-Palmolive (India)", or just "HDFC Bank" when both names are the same.
export function headline(brand: Brand): string {
  const short = brandShort(brand);
  return short === brand.company ? short : `${short} is from ${brand.company}`;
}

export function Avatar({ ticker, label }: { ticker: string; label: string }) {
  const hue = hueFor(ticker);
  return (
    <span className="gz-avatar" aria-hidden="true" style={{ "--hue": hue } as CSSProperties}>
      {label.charAt(0)}
    </span>
  );
}

export function Spark({ points }: { points?: PricePoint[] }) {
  if (!points || points.length < 2) return <div className="gz-spark-empty">No price history yet</div>;
  const W = 300;
  const H = 70;
  const closes = points.map((p) => p.close);
  const min = Math.min(...closes);
  const span = Math.max(...closes) - min || 1;
  const x = (i: number) => (i / (points.length - 1)) * W;
  const y = (v: number) => H - 4 - ((v - min) / span) * (H - 8);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.close).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="gz-spark" role="img" aria-label="Price trend" preserveAspectRatio="none">
      <path d={line} className={closes[closes.length - 1] >= closes[0] ? "up" : "down"} />
    </svg>
  );
}
