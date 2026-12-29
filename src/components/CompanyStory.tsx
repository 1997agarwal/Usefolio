import type { CSSProperties } from "react";
import { MY_TAGS, type MyTag } from "../lib/account";
import { CHECKLIST_QUESTIONS, knownChecks, type ChecklistId } from "../data/checklist";
import { companyNoteFor, newListingNote, oneOffFor } from "../data/companyNotes";
import type { CategoryId } from "../data/brands";
import { cautionsFor, debtFor, debtShort, formatCrore, formatPercent, isFinancial, madeLoss, yearEndLabel, type FundamentalsFile, type StockFundamentals } from "../lib/fundamentals";
import { competitorsFor, type ListedCompetitor } from "../lib/peers";
import type { WatchItem } from "../lib/watchlist";
import type { LessonId } from "../data/lessons";
import { brandShort, fmtPct, fmtPrice, headline, hueFor, pctChange, Spark, toneOf } from "./StockBits";
import { GrowthAndCash, HowItEarns, InsideShare, LendingOrClaims, PayoutsAndDates, WhoOwnsIt } from "./BusinessBits";
import { PriceAndRisk } from "./RiskBits";
import PriceChart from "./PriceChart";
import { AddIcon, CloseIcon } from "./Icons";
import { Locked } from "./SignUp";

// Everything about one company: price, numbers to decode, and its competitors.
// It describes. It never says buy, sell or hold.

interface Props {
  item: WatchItem;
  fundamentals: FundamentalsFile | null;
  inRoutine?: boolean;
  added?: boolean; // added from search, so it can be taken out here
  onToggleCompany?: () => void;
  learnedHere: string[];
  tag?: MyTag;
  note?: string;
  checked?: string[];
  onTag: (tag: MyTag | null) => void;
  onNote: (text: string) => void;
  onToggleCheck: (id: ChecklistId) => void;
  onCompare: (category: CategoryId, ticker: string) => void;
  onDecode: (lesson: LessonId) => void;
  onSignUp?: (why: string) => void; // set for a guest: the parts inside <Locked> are blurred
}

const PE_SCALE_CAP = 100; // one extreme P/E should not flatten every other bar

export default function CompanyStory({
  item,
  fundamentals,
  inRoutine = true,
  added = false,
  onToggleCompany,
  learnedHere,
  tag,
  note = "",
  checked,
  onTag,
  onNote,
  onToggleCheck,
  onCompare,
  onDecode,
  onSignUp,
}: Props) {
  const stocks = fundamentals?.stocks ?? {};
  const data = stocks[item.ticker];
  const brand = item.brands[0];
  const companyNote = companyNoteFor(item.ticker);
  const checkedIds = knownChecks(checked);
  const pct = pctChange(data);
  const hue = hueFor(item.ticker);
  const profitEntries = Object.entries(data?.netIncomeCrore ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const revenueEntries = Object.entries(data?.revenueCrore ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const latestProfit = profitEntries[profitEntries.length - 1] ?? null;
  const latestRevenue = revenueEntries[revenueEntries.length - 1] ?? null;
  const financial = isFinancial(item.ticker);
  const yearEnd = yearEndLabel(data);
  const oneOff = oneOffFor(item.ticker, data);
  const cautions = [...newListingNote(item.ticker), ...oneOff, ...cautionsFor(data, item.ticker)];

  const tiles: { id: LessonId; label: string; value: string; note?: string }[] = [
    madeLoss(data)
      ? { id: "ps", label: "Price-to-sales", value: data?.priceToSales?.toFixed(1) ?? "n/a", note: "No P/E: made a loss" }
      : { id: "pe", label: "P/E", value: data?.peRatio?.toFixed(1) ?? "n/a", note: "Last 12 months" },
    financial
      ? { id: "pb", label: "Price-to-book", value: data?.priceToBook?.toFixed(1) ?? "n/a", note: "Latest results" }
      : { id: "debt", label: "Debt-to-equity", value: debtShort(data?.debtToEquity), note: yearEnd ? `At ${yearEnd}` : undefined },
    { id: "profit", label: latestProfit ? `Profit ${latestProfit[0]}` : "Profit", value: latestProfit ? formatCrore(latestProfit[1]) : "n/a", note: yearEnd && latestProfit ? `Full year to ${yearEndLabel(data, latestProfit[0])}` : undefined },
    { id: "revenue", label: latestRevenue ? `Revenue ${latestRevenue[0]}` : "Revenue", value: latestRevenue ? formatCrore(latestRevenue[1]) : "n/a", note: yearEnd && latestRevenue ? `Full year to ${yearEndLabel(data, latestRevenue[0])}` : undefined },
    { id: "roe", label: "ROE", value: data?.returnOnEquity != null ? formatPercent(data.returnOnEquity) : "n/a", note: "Last 12 months" },
  ];

  return (
    <article className="story" aria-label={item.company}>
      <header className="story-hero" style={{ "--hue": hue } as CSSProperties}>
        <span className="gz-chip on-hero">
          {onSignUp ? item.reasons.join(" + ") || "In a typical day" : inRoutine && item.reasons.length === 0 ? "Added by you" : inRoutine ? `You use ${item.reasons.join(" + ").toLowerCase()}` : "Not in your routine"}
        </span>
        <h2>{headline(brand)}</h2>
        <p className="story-sub">NSE: {item.ticker} · {brand.whatYouUse}</p>
        <div className="story-price">
          <strong>{fmtPrice(data?.price)}</strong>
          <span className={`gz-change ${toneOf(pct)}`}>{fmtPct(pct)} in 12 months</span>
          {onToggleCompany && (added || !inRoutine) && (
            <button type="button" className={`add-pill ${added ? "on" : ""}`} onClick={onToggleCompany}>
              {added ? <CloseIcon /> : <AddIcon />}{added ? "Remove from my routine" : "Add to my routine"}
            </button>
          )}
        </div>
      </header>

      {(!data || data.error) && <p className="gz-caution">We have no numbers for this company yet.</p>}

      <PriceChart points={data?.priceHistory} ticker={item.ticker} has5y={fundamentals?.has5y} title="Share price" />

      <Locked title="Price and risk" why="See how far the price has moved, and how bumpy the ride has been." onSignUp={onSignUp}>
        <PriceAndRisk ticker={item.ticker} data={data} niftyHistory={fundamentals?.niftyHistory} />
      </Locked>

      {cautions.length > 0 && (
        <section className="gz-caution care" aria-label="Read these numbers with care">
          <strong>Read these numbers with care</strong>
          <ul>
            {cautions.map((c) => (
              <li key={c}>
                {c}
                {oneOff.includes(c) && companyNote?.oneOff && (
                  <> <a href={companyNote.oneOff.url} target="_blank" rel="noreferrer">Source: {companyNote.oneOff.source}</a></>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <HowItEarns ticker={item.ticker} />
      <InsideShare ticker={item.ticker} brand={brandShort(brand)} note={companyNote} data={data} />

      <Locked title="Decode the numbers" why="Tap any number to learn what it means, using this company as the example." onSignUp={onSignUp}>
        <section>
          <h3>Decode the numbers</h3>
          <div className="tiles">
            {tiles.map((t) => (
              <button key={t.id} type="button" className={`tile ${learnedHere.includes(t.id) ? "done" : ""}`} onClick={() => onDecode(t.id)}>
                <span className="tile-label">{t.label}</span>
                <strong>{t.value}</strong>
                {t.note && <span className="tile-note">{t.note}</span>}
                <span className="tile-cta">{learnedHere.includes(t.id) ? "✓ Decoded" : "What's this?"}</span>
              </button>
            ))}
          </div>
        </section>
      </Locked>

      <Locked title="Growth and cash" why="See whether sales and profit are growing, and whether the profit turns into cash." onSignUp={onSignUp}>
        <LendingOrClaims ticker={item.ticker} />

        <GrowthAndCash ticker={item.ticker} data={data} hasOneOff={oneOff.length > 0} />
      </Locked>

      <Locked title="The competition" why="See this company next to its listed rivals." onSignUp={onSignUp}>
        <Competition item={item} stocks={stocks} onCompare={() => onCompare(brand.category, item.ticker)} />
      </Locked>

      <Locked title="Owners, payouts and your own notes" why="See year-by-year results and who owns the company, and keep your own tags and notes." onSignUp={onSignUp}>
        {(revenueEntries.length > 0 || profitEntries.length > 0) && (
          <details className="fold">
            <summary>Revenue and profit, year by year</summary>
            <div className="mini-charts">
              {revenueEntries.length > 0 && (
                <YearBars title="Revenue" entries={revenueEntries} tone="rev" />
              )}
              {profitEntries.length > 0 && (
                <YearBars title="Profit" entries={profitEntries} tone="prof" />
              )}
            </div>
            <p className="fine-print">
              {yearEnd && `Full financial years. The newest one ended in ${yearEnd}. `}
              {revenueEntries.length > 0 && profitEntries.length > 0 && "Each chart uses its own scale so the profit trend stays readable."}
            </p>
          </details>
        )}

        <WhoOwnsIt ticker={item.ticker} />

        <PayoutsAndDates ticker={item.ticker} data={data} />

        <details className="fold">
          <summary>
            Quick check &amp; personal note
            {checkedIds.length > 0 && <span className="check-count">{checkedIds.length} of {CHECKLIST_QUESTIONS.length} checked</span>}
          </summary>
          <div className="check-list">
            {CHECKLIST_QUESTIONS.map((q) => {
              const on = checkedIds.includes(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-pressed={on}
                  className={`check-item ${on ? "on" : ""}`}
                  onClick={() => onToggleCheck(q.id)}
                >
                  <span className="tick" aria-hidden="true">{on ? "✓" : ""}</span>
                  <span>
                    <strong>{q.label}</strong>
                    <small>{q.hint}</small>
                  </span>
                </button>
              );
            })}
          </div>
          <label className="note-field">
            <span>Your own note</span>
            <textarea
              value={note}
              maxLength={500}
              rows={2}
              placeholder="Write what stood out to you (optional)…"
              onChange={(e) => onNote(e.target.value)}
            />
            <small className="fine-print">Saved only on this device. Not scored by Usefolio.</small>
          </label>
        </details>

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
      </Locked>

      <p className="fine-print">
        {companyNote?.dataNote ? `${companyNote.dataNote} ` : ""}
        {fundamentals ? `Numbers from ${new Date(data?.asOf ?? fundamentals.generatedAt).toLocaleDateString("en-IN")}, ${fundamentals.source}. ` : ""}
        {data?.fxRateToInr && data.reportedCurrency !== "INR"
          ? `Profit is reported in ${data.reportedCurrency} and converted at ₹${data.fxRateToInr.toFixed(2)}, so older years are approximate. `
          : ""}
        Not investment advice.
      </p>
    </article>
  );
}

function YearBars({ title, entries, tone }: { title: string; entries: [string, number][]; tone: "rev" | "prof" }) {
  const max = Math.max(1, ...entries.map(([, v]) => Math.abs(v)));
  const hasLoss = tone === "prof" && entries.some(([, v]) => v < 0);
  const scalePx = hasLoss ? 64 : 88;
  return (
    <div className="mini-chart">
      <h4>{title}</h4>
      <div className={`bars ${hasLoss ? "signed" : ""}`}>
        {entries.map(([year, v]) => {
          const barPx = Math.max(4, (Math.abs(v) / max) * scalePx);
          return (
            <div key={year} className="bar-col">
              <span className="bar-value">{formatCrore(v)}</span>
              <div className="bar-plot">
                <div className="bar-half pos">
                  {v >= 0 && <div className={`bar ${tone === "rev" ? "rev" : ""}`} style={{ height: `${barPx}px` }} />}
                </div>
                {hasLoss && (
                  <div className="bar-half neg">
                    {v < 0 && <div className="bar neg" style={{ height: `${barPx}px` }} />}
                  </div>
                )}
              </div>
              <span className="bar-label">{year}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Competition({ item, stocks, onCompare }: { item: WatchItem; stocks: Record<string, StockFundamentals>; onCompare: () => void }) {
  const { listed, other } = competitorsFor(item.ticker, item.brands);
  const own = stocks[item.ticker];
  const ownName = brandShort(item.brands[0]);
  const pes = [own, ...listed.map((l) => stocks[l.ticker])].map((d) => d?.peRatio ?? 0);
  const scale = Math.min(PE_SCALE_CAP, Math.max(10, ...pes));

  return (
    <section>
      <div className="section-head">
        <h3>The competition</h3>
        <button type="button" className="gz-link small-btn" onClick={onCompare}>
          Compare in category →
        </button>
      </div>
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
              <Rival key={l.ticker} rival={l} ownName={ownName} ownTicker={item.ticker} own={own} data={stocks[l.ticker]} scale={scale} />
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
  const over = has && pe > scale;
  return (
    <span className="pe">
      <span className="pe-track-wrap">
        <span className="pe-track">{has && <span className="pe-fill" style={{ width: `${Math.min(1, pe / scale) * 100}%` }} />}</span>
        {over && <span className="pe-over">▸ beyond {scale.toFixed(0)}</span>}
      </span>
      <b>{has ? pe.toFixed(1) : "n/a"}</b>
    </span>
  );
}

function Rival({ rival, ownName, ownTicker, own, data, scale }: {
  rival: ListedCompetitor;
  ownName: string;
  ownTicker: string;
  own?: StockFundamentals;
  data?: StockFundamentals;
  scale: number;
}) {
  const label = rival.knownAs.join(", ");
  const rows: [string, string, string][] = [
    ["Share price", fmtPrice(own?.price), fmtPrice(data?.price)],
    ["Last 12 months", fmtPct(pctChange(own)), fmtPct(pctChange(data))],
    ["P/E", own?.peRatio?.toFixed(1) ?? "n/a", data?.peRatio?.toFixed(1) ?? "n/a"],
    ...(madeLoss(own) || madeLoss(data) ? [["Price-to-sales", own?.priceToSales?.toFixed(1) ?? "n/a", data?.priceToSales?.toFixed(1) ?? "n/a"] as [string, string, string]] : []),
    ...(isFinancial(ownTicker) || isFinancial(rival.ticker) ? [["Price-to-book", own?.priceToBook?.toFixed(1) ?? "n/a", data?.priceToBook?.toFixed(1) ?? "n/a"] as [string, string, string]] : []),
    ["Debt-to-equity", debtFor(ownTicker, own), debtFor(rival.ticker, data)],
    ["Profit per ₹100 of sales", formatPercent(own?.profitMargin), formatPercent(data?.profitMargin)],
    ["Company size", formatCrore(own?.marketCapCrore), formatCrore(data?.marketCapCrore)],
  ];
  const rivalNote = companyNoteFor(rival.ticker)?.oneOff;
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
        {/* Skip any note that already shows above for this company, such as the one for banks. */}
        {[...newListingNote(rival.ticker), ...oneOffFor(rival.ticker, data), ...cautionsFor(data, rival.ticker)].filter((c) => !cautionsFor(own, ownTicker).includes(c)).map((c) => (
          <p key={c} className="gz-caution care">
            {c}
            {rivalNote && c === rivalNote.text && <> <a href={rivalNote.url} target="_blank" rel="noreferrer">Source: {rivalNote.source}</a></>}
          </p>
        ))}
        <p className="fine-print">
          NSE: {rival.ticker}. {label !== rival.company && `Numbers cover all of ${rival.company}, not just ${label}. `}
          A lower share price does not mean a cheaper company.
        </p>
      </div>
    </details>
  );
}
