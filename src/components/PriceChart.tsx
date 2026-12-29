import { useEffect, useState } from "react";
import { loadHistory5y } from "../lib/fundamentals";
import { PRICE_RANGES, rangePctChange, slicePriceRange, type PriceRange } from "../lib/priceRange";
import { fmtPct, toneOf, type PricePoint } from "./StockBits";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(2, 4)}`;
const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

// Weekly prices with 1M / 6M / 12M (and lazy-loaded 5Y when available) toggle. `neutral` drops up/down colours.
export default function PriceChart({
  points,
  ticker,
  has5y,
  title,
  neutral,
}: {
  points?: PricePoint[];
  ticker?: string;
  has5y?: boolean;
  title: string;
  neutral?: boolean;
}) {
  const [range, setRange] = useState<PriceRange>("12m");
  const [points5y, setPoints5y] = useState<PricePoint[] | null>(null);
  const [loading5y, setLoading5y] = useState(false);
  const [demerged, setDemerged] = useState(false);

  const canOffer5y = Boolean(ticker && has5y);

  useEffect(() => {
    if (range !== "5y" || !canOffer5y || !ticker) return;
    let cancelled = false;
    setLoading5y(true);
    loadHistory5y().then((file) => {
      if (cancelled) return;
      setPoints5y(file?.series[ticker] ?? []);
      setDemerged(Boolean(file?.demerged?.[ticker]));
      setLoading5y(false);
    });
    return () => {
      cancelled = true;
    };
  }, [range, canOffer5y, ticker]);

  if (!points || points.length < 2) return <p className="muted small">No price history yet.</p>;

  const availableRanges = canOffer5y ? PRICE_RANGES : PRICE_RANGES.filter((r) => r.id !== "5y");
  const activeId: PriceRange = range === "5y" && !canOffer5y ? "12m" : range;
  const source = activeId === "5y" && points5y && points5y.length > 0 ? points5y : points;
  const slice = slicePriceRange(source, activeId);
  const shown = slice.points;
  const pct = rangePctChange(slice);
  const activeRange = PRICE_RANGES.find((r) => r.id === activeId)!;

  const W = 640;
  const H = 210;
  const PAD = { top: 14, right: 12, bottom: 28, left: 74 };
  const closes = shown.map((p) => p.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const base = H - PAD.bottom;
  const last = shown.length - 1;
  const x = (i: number) => PAD.left + (last === 0 ? 0.5 : i / last) * (W - PAD.left - PAD.right);
  const y = (v: number) => base - ((v - min) / span) * (base - PAD.top);
  const line = shown.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.close).toFixed(1)}`).join(" ");
  const ticks = last >= 2 ? [0, Math.floor(last / 2), last] : last === 1 ? [0, 1] : [0];
  const label = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: v < 100 ? 1 : 0 })}`;
  const when = activeId === "1m" ? dayLabel : monthLabel; // months alone would repeat on a one-month axis
  const chartTone = neutral ? "neutral" : closes[last] >= closes[0] ? "up" : "down";

  return (
    <figure className={`chart ${chartTone}`}>
      <div className="chart-head">
        <figcaption>
          {title}, {when(shown[0].date)} to {when(shown[last].date)}
          {pct != null && (
            <span className={`chart-pct ${neutral ? "" : toneOf(pct)}`}> · {fmtPct(pct)}</span>
          )}
        </figcaption>
        <div className="range-pills" role="group" aria-label="Chart range">
          {availableRanges.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={activeId === r.id}
              className={`range-pill ${activeId === r.id ? "on" : ""}`}
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {loading5y && activeId === "5y" && (
        <p className="muted small chart-partial">Loading 5-year history…</p>
      )}
      {!loading5y && activeId === "5y" && !points5y?.length && (
        <p className="muted small chart-partial">The 5-year prices could not be loaded. This is the last 12 months.</p>
      )}
      {!loading5y && slice.partial && (activeId !== "5y" || Boolean(points5y?.length)) && (
        <p className="muted small chart-partial">
          Showing all {shown.length} weeks available (less than {activeRange.label} of history).
          {demerged && " This company split in two. We leave out prices from before that, because they were for both parts."}
        </p>
      )}
      {shown.length >= 2 ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, ${activeRange.label} weekly, from ${label(closes[0])} to ${label(closes[last])}`}>
          {[...new Set([max, min])].map((v, i) => (
            <g key={i}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
              <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="axis">{label(v)}</text>
            </g>
          ))}
          <path d={`${line} L${x(last)},${base} L${x(0)},${base} Z`} className="area" />
          <path d={line} className="line" />
          <circle cx={x(last)} cy={y(closes[last])} r="4.5" className="dot" />
          {ticks.map((i, k) => (
            <text key={i} x={x(i)} y={H - 6} textAnchor={k === 0 ? "start" : k === ticks.length - 1 ? "end" : "middle"} className="axis">{when(shown[i].date)}</text>
          ))}
        </svg>
      ) : (
        <p className="muted small">Not enough weekly points for {activeRange.label}.</p>
      )}
    </figure>
  );
}
