import { useEffect, useMemo, useState } from "react";
import type { Account, MyTag } from "../lib/account";
import { MY_TAGS } from "../lib/account";
import { buildWatchlist, type WatchItem } from "../lib/watchlist";
import { competitorsFor } from "../lib/peers";
import {
  cautionsFor,
  debtShort,
  formatCrore,
  formatPercent,
  median,
  type FundamentalsFile,
  type StockFundamentals,
} from "../lib/fundamentals";
import { BRANDS, CATEGORIES, type Brand, type CategoryId } from "../data/brands";
import { ROUTINE_STEPS, type RoutineOption, type RoutineStep } from "../data/routines";

interface Props {
  account: Account;
  selections: string[];
  assumedDefaults: boolean;
  fundamentals: FundamentalsFile | null;
  tags: Record<string, MyTag>;
  onSetTag: (ticker: string, tag: MyTag | null) => void;
  onEdit: () => void;
  onLogout: () => void;
}

interface Pick {
  option: RoutineOption;
  brands: Brand[];
}

interface DaySection {
  step: RoutineStep;
  picks: Pick[];
}

const BRAND_BY_ID = new Map(BRANDS.map((b) => [b.id, b]));
const PE_SCALE_CAP = 100; // P/E bars stop at this value so one outlier does not flatten the rest

export default function Dashboard({
  account,
  selections,
  assumedDefaults,
  fundamentals,
  tags,
  onSetTag,
  onEdit,
  onLogout,
}: Props) {
  const watchlist = useMemo(() => buildWatchlist(selections), [selections]);
  const [openTicker, setOpenTicker] = useState<string | null>(null);
  const [tabId, setTabId] = useState<string | null>(null);

  const sections = useMemo<DaySection[]>(
    () =>
      ROUTINE_STEPS.map((step) => ({
        step,
        picks: step.options
          .filter((o) => selections.includes(o.id))
          .map((option) => ({
            option,
            brands: option.brandIds.map((id) => BRAND_BY_ID.get(id)).filter((b): b is Brand => b != null),
          })),
      })).filter((s) => s.picks.length > 0),
    [selections],
  );

  // Median P/E of listed companies per category: the yardstick for "peers".
  const categoryMedian = useMemo(() => {
    const out = new Map<CategoryId, number | null>();
    for (const cat of CATEGORIES) {
      const pes = [...new Map(BRANDS.filter((b) => b.category === cat.id).map((b) => [b.ticker, b])).values()]
        .map((b) => fundamentals?.stocks[b.ticker]?.peRatio)
        .filter((v): v is number => v != null && v > 0);
      out.set(cat.id, median(pes));
    }
    return out;
  }, [fundamentals]);

  const active = sections.find((s) => s.step.id === tabId) ?? sections[0] ?? null;
  const open = watchlist.find((w) => w.ticker === openTicker) ?? null;
  const peMedian = useMemo(
    () => median(watchlist.map((w) => fundamentals?.stocks[w.ticker]?.peRatio).filter((v): v is number => v != null && v > 0)),
    [watchlist, fundamentals],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenTicker(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const firstName = account.name.split(" ")[0];
  const productCount = sections.reduce((n, s) => n + s.picks.length, 0);

  return (
    <div className="dash">
      <header className="dash-top">
        <div>
          <span className="brand-mark">Usefolio</span>
          <h1>Hi {firstName}, your day</h1>
          <p className="muted small">Products you use, the listed companies behind them, and how they compare.</p>
        </div>
        <div className="dash-actions">
          <button type="button" className="primary" onClick={onEdit}>Edit routine</button>
          <button type="button" className="ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>

      {assumedDefaults && (
        <div className="notice">
          <strong>Typical day, not yours.</strong> You skipped the questions, so we picked common choices.
        </div>
      )}
      {!fundamentals && (
        <div className="notice warn">
          Company numbers are not loaded. Run <code>python scripts/fetch_fundamentals.py</code> to create them.
        </div>
      )}

      <section className="kpis">
        <div className="kpi">
          <span className="kpi-label">Products</span>
          <span className="kpi-value">{productCount}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Listed companies</span>
          <span className="kpi-value">{watchlist.length}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Median P/E</span>
          <span className="kpi-value">{peMedian == null ? "n/a" : peMedian.toFixed(1)}</span>
        </div>
      </section>

      {sections.length === 0 ? (
        <div className="notice">
          Nothing picked yet. <button type="button" className="link" onClick={onEdit}>Pick your routine</button>.
        </div>
      ) : (
        <>
          <div className="tabs" role="tablist" aria-label="Parts of your day">
            {sections.map((s) => (
              <button
                key={s.step.id}
                type="button"
                role="tab"
                aria-selected={active?.step.id === s.step.id}
                className={`tab ${active?.step.id === s.step.id ? "active" : ""}`}
                onClick={() => setTabId(s.step.id)}
              >
                {shortTitle(s.step)}
                <span className="tab-count">{s.picks.length}</span>
              </button>
            ))}
          </div>

          {active && (
            <section className="card" role="tabpanel">
              <div className="card-head">
                <h2>{active.step.title}</h2>
                <span className="muted small">{active.step.question}</span>
              </div>

              {active.picks.map((p) => (
                <div className="pick" key={p.option.id}>
                  <div className="pick-title">
                    <strong>{p.option.label}</strong>
                  </div>
                  {p.brands.map((brand) => (
                    <CompanyRow
                      key={brand.id}
                      brand={brand}
                      data={fundamentals?.stocks[brand.ticker]}
                      tag={tags[brand.ticker]}
                      categoryMedian={categoryMedian.get(brand.category) ?? null}
                      categoryName={CATEGORIES.find((c) => c.id === brand.category)?.name ?? ""}
                      onOpen={() => setOpenTicker(brand.ticker)}
                    />
                  ))}
                </div>
              ))}
            </section>
          )}
        </>
      )}

      {open && (
        <StockDetail
          item={open}
          data={fundamentals?.stocks[open.ticker]}
          stocks={fundamentals?.stocks ?? {}}
          peMedian={peMedian}
          tag={tags[open.ticker]}
          onTag={(t) => onSetTag(open.ticker, t)}
          generatedAt={fundamentals?.generatedAt}
          source={fundamentals?.source}
          onClose={() => setOpenTicker(null)}
        />
      )}

      <footer className="disclaimer">
        <p>
          Usefolio is for learning. It shows the companies behind products you use. It does not tell you whether to
          buy or sell any share, and the tags you set are your own labels. Numbers come from a free, unofficial data
          source and can be late or wrong. Check them on NSE or the company's filings, and talk to a SEBI-registered
          adviser before you invest.
        </p>
      </footer>
    </div>
  );
}

function shortTitle(step: RoutineStep): string {
  return step.title.replace("Your ", "").replace(" routine", "");
}

// Where this company's P/E sits against its category median.
function peerTone(pe: number | null | undefined, peerMedian: number | null): { tone: string; tag: string } {
  if (pe == null || pe <= 0) return { tone: "none", tag: "No P/E" };
  if (peerMedian == null) return { tone: "none", tag: "No peers" };
  const ratio = pe / peerMedian;
  if (ratio >= 1.25) return { tone: "high", tag: "Above peers" };
  if (ratio <= 0.8) return { tone: "low", tag: "Below peers" };
  return { tone: "inline", tag: "In line" };
}

function hueFor(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

function CompanyRow({
  brand,
  data,
  tag,
  categoryMedian,
  categoryName,
  onOpen,
}: {
  brand: Brand;
  data?: StockFundamentals;
  tag?: MyTag;
  categoryMedian: number | null;
  categoryName: string;
  onOpen: () => void;
}) {
  const name = data?.name ?? brand.company;
  const pe = data?.peRatio;
  const { tone, tag: toneTag } = peerTone(pe, categoryMedian);
  const scaleMax = categoryMedian ? Math.min(PE_SCALE_CAP, Math.max(categoryMedian * 2, 10)) : PE_SCALE_CAP / 2;
  const fill = pe != null && pe > 0 ? Math.min(1, pe / scaleMax) : 0;
  const marker = categoryMedian ? Math.min(1, categoryMedian / scaleMax) : null;

  const years = data?.netIncomeCrore ? Object.keys(data.netIncomeCrore).sort().slice(-5) : [];
  const profitValues = years.map((y) => data!.netIncomeCrore![y]);
  const maxProfit = Math.max(1, ...profitValues.map((v) => Math.abs(v)));

  return (
    <button type="button" className="row" onClick={onOpen} title={`${name} in ${categoryName}`}>
      <span
        className="avatar"
        style={{ background: `hsl(${hueFor(brand.ticker)} 55% 92%)`, color: `hsl(${hueFor(brand.ticker)} 45% 28%)` }}
      >
        {name.charAt(0)}
      </span>

      <span className="row-main">
        <strong>{name}</strong>
        <span className="muted small">
          NSE: {brand.ticker} · makes {brand.brand}
        </span>
        <span className="vs small">vs {brand.competitors.slice(0, 2).join(", ")}</span>
      </span>

      <span className="row-price">
        <strong>{data?.price != null ? `₹${data.price.toLocaleString("en-IN")}` : "n/a"}</strong>
        <span className="muted small">share price</span>
        {tag && <span className={`my-tag chip ${tag.toLowerCase()}`}>{tag}</span>}
      </span>

      <span className="row-pe">
        <span className="pe-top">
          <strong>P/E {pe != null ? pe.toFixed(1) : "n/a"}</strong>
          <span className={`peer-tag ${tone}`}>{toneTag}</span>
        </span>
        <span className="pe-track" aria-hidden="true">
          <span className={`pe-fill ${tone}`} style={{ width: `${fill * 100}%` }} />
          {marker != null && <span className="pe-median" style={{ left: `${marker * 100}%` }} />}
        </span>
      </span>

      <span className="row-spark" aria-label={`Yearly profit of ${name}`}>
        {profitValues.length === 0 ? (
          <span className="muted small">no history</span>
        ) : (
          profitValues.map((v, i) => (
            <span
              key={years[i]}
              className={`spark-bar ${v < 0 ? "neg" : ""}`}
              style={{ height: `${Math.max(3, (Math.abs(v) / maxProfit) * 28)}px` }}
              title={`${years[i]}: ${formatCrore(v)}`}
            />
          ))
        )}
      </span>
    </button>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthLabel(date: string): string {
  return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(2, 4)}`;
}

// Weekly closing prices for the last 12 months, drawn as a line.
function PriceChart({ points }: { points?: { date: string; close: number }[] }) {
  if (!points || points.length < 2) {
    return <p className="muted small">Price history is not available for this company yet.</p>;
  }
  const W = 560;
  const H = 190;
  const PAD = 34;
  const closes = points.map((p) => p.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const x = (i: number) => PAD + (i / (points.length - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - ((v - min) / span) * (H - 2 * PAD);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.close).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`;
  const first = closes[0];
  const last = closes[closes.length - 1];
  const change = ((last - first) / first) * 100;
  const ticks = [0, Math.floor((points.length - 1) / 2), points.length - 1];

  return (
    <div className="chart">
      <div className="chart-head">
        <strong>Share price, last 12 months</strong>
        <span className={`change ${change >= 0 ? "up" : "down"}`}>
          {change >= 0 ? "+" : ""}
          {change.toFixed(1)}%
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Share price over 12 months, ${change.toFixed(1)} percent change`}>
        <line x1={PAD} x2={W - PAD} y1={y(max)} y2={y(max)} className="grid" />
        <line x1={PAD} x2={W - PAD} y1={y(min)} y2={y(min)} className="grid" />
        <text x={PAD - 6} y={y(max) + 4} textAnchor="end" className="axis">₹{Math.round(max).toLocaleString("en-IN")}</text>
        <text x={PAD - 6} y={y(min) + 4} textAnchor="end" className="axis">₹{Math.round(min).toLocaleString("en-IN")}</text>
        <path d={area} className="area" />
        <path d={line} className="line" />
        {ticks.map((i, k) => (
          <text
            key={i}
            x={x(i)}
            y={H - 8}
            textAnchor={k === 0 ? "start" : k === ticks.length - 1 ? "end" : "middle"}
            className="axis"
          >
            {monthLabel(points[i].date)}
          </text>
        ))}
      </svg>
      <p className="small muted">
        Latest ₹{last.toLocaleString("en-IN", { maximumFractionDigits: 2 })}. Low ₹{min.toLocaleString("en-IN")}, high ₹
        {max.toLocaleString("en-IN")}. Past prices do not predict future prices.
      </p>
    </div>
  );
}

// Side-by-side P/E bars: this company against each listed competitor.
function CompetitorsPanel({
  item,
  stocks,
}: {
  item: WatchItem;
  stocks: Record<string, StockFundamentals>;
}) {
  const seen = new Map<string, Brand>();
  const other = new Set<string>();
  for (const b of item.brands) {
    const c = competitorsFor(b);
    c.listed.forEach((l) => seen.set(l.ticker, l));
    c.other.forEach((o) => other.add(o));
  }
  const own = stocks[item.ticker]?.peRatio;
  const listed = [...seen.values()];
  const pes = [own, ...listed.map((l) => stocks[l.ticker]?.peRatio)].filter((v): v is number => v != null && v > 0);
  const scale = Math.min(PE_SCALE_CAP, Math.max(10, ...pes));
  const bar = (v: number | null | undefined) => (v != null && v > 0 ? Math.min(1, v / scale) * 100 : 0);

  return (
    <div className="comp">
      <div className="chart-head">
        <strong>Competitors: P/E side by side</strong>
      </div>
      {listed.length === 0 ? (
        <p className="small muted">None of this company's competitors are in our tracked list yet.</p>
      ) : (
        listed.map((l) => {
          const pe = stocks[l.ticker]?.peRatio;
          return (
            <div className="comp-row" key={l.ticker}>
              <div className="comp-name">
                <strong>{stocks[l.ticker]?.name ?? l.company}</strong>
                <span className="muted small">NSE: {l.ticker}</span>
              </div>
              <div className="comp-bars">
                <div className="comp-bar-line">
                  <span className="small">{item.brands[0].brand.split(",")[0]}</span>
                  <span className="comp-track"><span className="comp-fill own" style={{ width: `${bar(own)}%` }} /></span>
                  <span className="small">{own != null ? own.toFixed(1) : "n/a"}</span>
                </div>
                <div className="comp-bar-line">
                  <span className="small">{l.brand.split(",")[0]}</span>
                  <span className="comp-track"><span className="comp-fill other" style={{ width: `${bar(pe)}%` }} /></span>
                  <span className="small">{pe != null ? pe.toFixed(1) : "n/a"}</span>
                </div>
              </div>
            </div>
          );
        })
      )}
      {other.size > 0 && (
        <p className="small muted">Also in this space, not tracked here: {[...other].join(", ")}.</p>
      )}
      <p className="fine-print">Bars show P/E. Shorter is cheaper per rupee of profit, but the numbers only mean something with the company's growth in view.</p>
    </div>
  );
}

function TagPicker({ tag, onTag }: { tag?: MyTag; onTag: (t: MyTag | null) => void }) {
  return (
    <div className="tagpick">
      <span className="muted small">Your tag</span>
      <div className="tag-buttons">
        {MY_TAGS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tag === t}
            className={`my-tag-btn ${t.toLowerCase()} ${tag === t ? "on" : ""}`}
            onClick={() => onTag(tag === t ? null : t)}
          >
            {t}
          </button>
        ))}
      </div>
      <span className="fine-print">Your own label, saved in this browser. Usefolio never sets a tag or recommends one.</span>
    </div>
  );
}

function StockDetail({
  item,
  data,
  stocks,
  peMedian,
  tag,
  onTag,
  generatedAt,
  source,
  onClose,
}: {
  item: WatchItem;
  data?: StockFundamentals;
  stocks: Record<string, StockFundamentals>;
  peMedian: number | null;
  tag?: MyTag;
  onTag: (t: MyTag | null) => void;
  generatedAt?: string;
  source?: string;
  onClose: () => void;
}) {
  const years = data?.netIncomeCrore ? Object.keys(data.netIncomeCrore).sort() : [];
  const profit = years.map((y) => ({ year: y, value: data!.netIncomeCrore![y] }));
  const maxProfit = Math.max(1, ...profit.map((p) => Math.abs(p.value)));
  const first = profit[0]?.value;
  const last = profit[profit.length - 1]?.value;
  const trend =
    first == null || last == null
      ? "Profit history is not available."
      : last > first
        ? `Profit rose from ${formatCrore(first)} to ${formatCrore(last)} over the years shown.`
        : `Profit fell or stayed flat, from ${formatCrore(first)} to ${formatCrore(last)} over the years shown.`;

  const pe = data?.peRatio;
  const de = data?.debtToEquity;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(e) => e.stopPropagation()}>
        <button className="close" type="button" onClick={onClose} aria-label="Close">×</button>
        <span className="ticker">NSE: {item.ticker}</span>
        <h2 id="detail-title">{data?.name ?? item.company}</h2>
        {data?.error && <p className="notice warn">No data for this ticker ({data.error}). Check the symbol on NSE.</p>}

        <TagPicker tag={tag} onTag={onTag} />

        <div className="detail-block">
          <PriceChart points={data?.priceHistory} />
        </div>

        <div className="why">
          <strong>Why you see this</strong>
          <p>
            You use {item.brands.map((b) => b.brand).join(", ")}, which {item.brands.length === 1 ? "is" : "are"} made
            by this company.
          </p>
          <p className="muted small">Your choices: {item.reasons.join(" · ")}</p>
        </div>

        <div className="detail-block">
          <CompetitorsPanel item={item} stocks={stocks} />
        </div>

        <div className="metrics">
          <Metric
            title="Share price and size"
            value={data?.price != null ? `₹${data.price.toLocaleString("en-IN")}` : "n/a"}
            body={`Market value of the whole company: ${formatCrore(data?.marketCapCrore)}. This is the price of one share, not a sign of whether it is cheap or expensive.`}
          />
          <Metric
            title="P/E ratio"
            value={pe != null ? pe.toFixed(1) : "n/a"}
            body={
              pe != null
                ? `You pay about ₹${pe.toFixed(0)} for every ₹1 the company earns in a year. ${
                    peMedian != null
                      ? `Your day's companies have a median of ${peMedian.toFixed(1)}. A much higher number means you pay more for each rupee of profit.`
                      : ""
                  }`
                : "Not available. This usually means the company made a loss in the last year, so there is no profit to divide by."
            }
          />
          <Metric
            title="Debt-to-equity"
            value={debtShort(de)}
            body={
              de == null
                ? "Not available for this company."
                : de < 0
                  ? "Not meaningful here: the owners' equity is negative, so there is no positive base to compare debt against."
                  : `For every ₹1 of owners' money, the company owes about ₹${de.toFixed(2)}. Lower means less borrowing. Banks and lenders naturally borrow more, so compare within the same industry.`
            }
            footnote={data?.debtToEquitySource ? `Source: ${data.debtToEquitySource}` : undefined}
          />
          <Metric
            title="Return on equity"
            value={formatPercent(data?.returnOnEquity)}
            body="How much profit the company makes on its owners' money in a year. Steady, high numbers are a good sign, but check the trend."
          />
          <Metric
            title="Profit margin"
            value={formatPercent(data?.profitMargin)}
            body="Out of every ₹100 of sales, how many rupees are left as profit after all costs."
          />
        </div>

        {cautionsFor(data).map((c) => (
          <div key={c} className="notice warn small">{c}</div>
        ))}

        <div className="profit">
          <strong>Profit over the years</strong>
          {profit.length === 0 ? (
            <p className="muted small">Profit history is not available.</p>
          ) : (
            <>
              <div className="bars">
                {profit.map((p) => (
                  <div key={p.year} className="bar-col">
                    <div
                      className={`bar ${p.value < 0 ? "neg" : ""}`}
                      style={{ height: `${Math.max(4, (Math.abs(p.value) / maxProfit) * 120)}px` }}
                      title={formatCrore(p.value)}
                    />
                    <span className="bar-label">{p.year}</span>
                  </div>
                ))}
              </div>
              <p className="small">{trend}</p>
            </>
          )}
        </div>

        <p className="fine-print">
          {generatedAt ? `Numbers from ${new Date(generatedAt).toLocaleString("en-IN")}. ` : ""}
          {data?.reportedCurrency && data.reportedCurrency !== "INR" && data.fxRateToInr
            ? `This company reports in ${data.reportedCurrency}; profit and revenue were converted to rupees at about ₹${data.fxRateToInr.toFixed(2)} per ${data.reportedCurrency} (today's rate, so older years are approximate). `
            : ""}
          {source ?? ""} Not investment advice.
        </p>
      </div>
    </div>
  );
}

function Metric({ title, value, body, footnote }: { title: string; value: string; body: string; footnote?: string }) {
  return (
    <div className="metric">
      <div className="metric-head">
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
      <p className="small">{body}</p>
      {footnote && <p className="fine-print">{footnote}</p>}
    </div>
  );
}
