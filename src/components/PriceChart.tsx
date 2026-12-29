import type { PricePoint } from "./StockBits";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(2, 4)}`;

// 12 months of weekly prices. `neutral` drops the up/down colours.
export default function PriceChart({ points, title, neutral }: { points?: PricePoint[]; title: string; neutral?: boolean }) {
  if (!points || points.length < 2) return <p className="muted small">No price history yet.</p>;
  const W = 640;
  const H = 210;
  const PAD = { top: 14, right: 12, bottom: 28, left: 74 };
  const closes = points.map((p) => p.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const base = H - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (points.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => base - ((v - min) / span) * (base - PAD.top);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.close).toFixed(1)}`).join(" ");
  const last = points.length - 1;
  const ticks = [0, Math.floor(last / 2), last];
  const label = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: v < 100 ? 1 : 0 })}`;

  return (
    <figure className={`chart ${neutral ? "neutral" : closes[last] >= closes[0] ? "up" : "down"}`}>
      <figcaption>{title}, {monthLabel(points[0].date)} to {monthLabel(points[last].date)}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, weekly, from ${label(closes[0])} to ${label(closes[last])}`}>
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
          <text key={i} x={x(i)} y={H - 6} textAnchor={k === 0 ? "start" : k === 2 ? "end" : "middle"} className="axis">{monthLabel(points[i].date)}</text>
        ))}
      </svg>
    </figure>
  );
}
