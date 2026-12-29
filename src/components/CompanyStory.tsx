import { MY_TAGS, type MyTag } from "../lib/account";
import { cautionsFor, debtShort, formatCrore, formatPercent, type FundamentalsFile, type StockFundamentals } from "../lib/fundamentals";
import { competitorsFor, type ListedCompetitor } from "../lib/peers";
import type { WatchItem } from "../lib/watchlist";
import type { LessonId } from "../data/lessons";
import { brandShort, fmtPct, fmtPrice, headline, hueFor, pctChange, Spark, toneOf, type PricePoint } from "./StockBits";

// Everything about one company: price, numbers to decode, and its competitors.
// It describes. It never says buy, sell or hold.

interface Props {
  item: WatchItem;
  fundamentals: FundamentalsFile | null;
  learnedHere: string[];
  tag?: MyTag;
  onTag: (tag: MyTag | null) => void;
  onDecode: (lesson: LessonId) => void;
}

const PE_SCALE_CAP = 100; // one extreme P/E should not flatten every other bar

export default function CompanyStory({ item, fundamentals, learnedHere, tag, onTag, onDecode }: Props) {
  const stocks = fundamentals?.stocks ?? {};
  const data = stocks[item.ticker];
  const brand = item.brands[0];
  const pct = pctChange(data);
  const hue = hueFor(item.ticker);
  const years = Object.entries(data?.netIncomeCrore ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const latest = years[years.length - 1];
  const maxProfit = Math.max(1, ...years.map(([, v]) => Math.abs(v)));

  const tiles: { id: LessonId; label: string; value: string }[] = [
    { id: "pe", label: "P/E", value: data?.peRatio != null ? data.peRatio.toFixed(1) : "n/a" },
    { id: "debt", label: "Debt-to-equity", value: debtShort(data?.debtToEquity) },
    { id: "profit", label: latest ? `Profit ${latest[0]}` : "Profit", value: latest ? formatCrore(latest[1]) : "n/a" },
  ];

  return (
    <article className="story" aria-label={item.company}>
      <header className="story-hero" style={{ background: `linear-gradient(135deg, hsl(${hue} 80% 93%), hsl(${(hue + 50) % 360} 85% 95%))` }}>
        <span className="gz-chip on-hero">You use {item.reasons.join(" + ").toLowerCase()}</span>
        <h2>{headline(brand)}</h2>
        <p className="story-sub">NSE: {item.ticker} · {brand.whatYouUse}</p>
        <div className="story-price">
          <strong>{fmtPrice(data?.price)}</strong>
          <span className={`gz-change ${toneOf(pct)}`}>{fmtPct(pct)} in 12 months</span>
        </div>
      </header>

      {(!data || data.error) && <p className="gz-caution">We have no numbers for this company yet.</p>}

      <PriceChart points={data?.priceHistory} />

      {cautionsFor(data).map((c) => (
        <p key={c} className="gz-caution">{c}</p>
      ))}

      <section>
        <h3>Decode the numbers</h3>
        <div className="tiles">
          {tiles.map((t) => (
            <button key={t.id} type="button" className={`tile ${learnedHere.includes(t.id) ? "done" : ""}`} onClick={() => onDecode(t.id)}>
              <span className="tile-label">{t.label}</span>
              <strong>{t.value}</strong>
              <span className="tile-cta">{learnedHere.includes(t.id) ? "✓ Decoded" : "What's this?"}</span>
            </button>
          ))}
        </div>
      </section>

      <Competition item={item} stocks={stocks} />

      {years.length > 0 && (
        <details className="fold">
          <summary>Profit, year by year</summary>
          <div className="bars">
            {years.map(([year, v]) => (
              <div key={year} className="bar-col">
                <span className="bar-value">{formatCrore(v)}</span>
                <div className={`bar ${v < 0 ? "neg" : ""}`} style={{ height: `${Math.max(4, (Math.abs(v) / maxProfit) * 100)}px` }} />
                <span className="bar-label">{year}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      <section>
        <h3>Your tag</h3>
        <div className="tag-buttons">
          {MY_TAGS.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} className={`my-tag-btn ${tag === t ? "on" : ""}`} onClick={() => onTag(tag === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
        <p className="fine-print">Your own note, saved in this browser. Usefolio never picks one for you.</p>
      </section>

      <p className="fine-print">
        {fundamentals ? `Numbers from ${new Date(data?.asOf ?? fundamentals.generatedAt).toLocaleDateString("en-IN")}, ${fundamentals.source}. ` : ""}
        {data?.fxRateToInr && data.reportedCurrency !== "INR"
          ? `Profit is reported in ${data.reportedCurrency} and converted at ₹${data.fxRateToInr.toFixed(2)}, so older years are approximate. `
          : ""}
        Not investment advice.
      </p>
    </article>
  );
}

function Competition({ item, stocks }: { item: WatchItem; stocks: Record<string, StockFundamentals> }) {
  const { listed, other } = competitorsFor(item.ticker, item.brands);
  const own = stocks[item.ticker];
  const ownName = brandShort(item.brands[0]);
  const pes = [own, ...listed.map((l) => stocks[l.ticker])].map((d) => d?.peRatio ?? 0);
  const scale = Math.min(PE_SCALE_CAP, Math.max(10, ...pes));

  return (
    <section>
      <h3>The competition</h3>
      {listed.length > 0 && (
        <>
          <p className="muted small">What people pay for ₹1 of yearly profit (P/E). Tap a rival to compare.</p>
          <div className="rivals">
            <div className="rival own">
              <div className="rival-row">
                <span className="rival-name"><strong>{ownName}</strong><small>This one</small></span>
                <PeBar pe={own?.peRatio} scale={scale} />
              </div>
            </div>
            {listed.map((l) => (
              <Rival key={l.ticker} rival={l} ownName={ownName} own={own} data={stocks[l.ticker]} scale={scale} />
            ))}
          </div>
        </>
      )}
      {other.length > 0 && (
        <p className="muted small">
          {listed.length > 0 ? "Also competing" : "Its rivals here are"}, with no NSE share to look at: {other.map((o) => o.replace(/\s*\(.*?\)/g, "")).join(", ")}.
        </p>
      )}
    </section>
  );
}

function PeBar({ pe, scale }: { pe?: number | null; scale: number }) {
  const has = pe != null && pe > 0;
  return (
    <span className="pe">
      <span className="pe-track">{has && <span className="pe-fill" style={{ width: `${Math.min(1, pe / scale) * 100}%` }} />}</span>
      <b>{has ? pe.toFixed(1) : "n/a"}</b>
    </span>
  );
}

function Rival({ rival, ownName, own, data, scale }: {
  rival: ListedCompetitor;
  ownName: string;
  own?: StockFundamentals;
  data?: StockFundamentals;
  scale: number;
}) {
  const label = rival.knownAs.join(", ");
  const rows: [string, string, string][] = [
    ["Share price", fmtPrice(own?.price), fmtPrice(data?.price)],
    ["Last 12 months", fmtPct(pctChange(own)), fmtPct(pctChange(data))],
    ["P/E", own?.peRatio?.toFixed(1) ?? "n/a", data?.peRatio?.toFixed(1) ?? "n/a"],
    ["Debt-to-equity", debtShort(own?.debtToEquity), debtShort(data?.debtToEquity)],
    ["Profit per ₹100 of sales", formatPercent(own?.profitMargin), formatPercent(data?.profitMargin)],
    ["Company size", formatCrore(own?.marketCapCrore), formatCrore(data?.marketCapCrore)],
  ];
  return (
    <details className="rival">
      <summary className="rival-row">
        <span className="rival-name"><strong>{label}</strong><small>{rival.company}</small></span>
        <PeBar pe={data?.peRatio} scale={scale} />
      </summary>
      <div className="rival-body">
        <Spark points={data?.priceHistory} />
        <table className="versus">
          <thead>
            <tr><th scope="col"><span className="sr-only">Measure</span></th><th scope="col">{ownName}</th><th scope="col">{label}</th></tr>
          </thead>
          <tbody>
            {rows.map(([name, a, b]) => (
              <tr key={name}><th scope="row">{name}</th><td>{a}</td><td>{b}</td></tr>
            ))}
          </tbody>
        </table>
        {cautionsFor(data).map((c) => <p key={c} className="gz-caution">{c}</p>)}
        <p className="fine-print">
          NSE: {rival.ticker}. {label !== rival.company && `Numbers cover all of ${rival.company}, not just ${label}. `}
          A lower share price does not mean a cheaper company.
        </p>
      </div>
    </details>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(2, 4)}`;

function PriceChart({ points }: { points?: PricePoint[] }) {
  if (!points || points.length < 2) return <p className="muted small">No price history for this company yet.</p>;
  const W = 640;
  const H = 210;
  const PAD = { top: 14, right: 12, bottom: 28, left: 58 };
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
    <figure className={`chart ${closes[last] >= closes[0] ? "up" : "down"}`}>
      <figcaption>Share price, {monthLabel(points[0].date)} to {monthLabel(points[last].date)}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weekly share price, from ${label(closes[0])} to ${label(closes[last])}`}>
        {[max, min].map((v, i) => (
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
