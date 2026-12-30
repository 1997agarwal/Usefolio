import { useEffect, useMemo, useRef, useState } from "react";
import { BRANDS } from "../data/brands";
import {
  BEFORE_FIRST_SHARE,
  COSTS_CHECKED_ON,
  DELIVERY_COSTS,
  INDEX_FUND_POINTS,
  MISSING_INDUSTRIES,
  SAFETY_RED_FLAGS,
  SEBI_FO_STUDY,
  SEBI_LINKS,
} from "../data/wholePicture";
import { industryBreakdown, lookBackNotes, type LookBackStage } from "../lib/wholePicture";
import type { WatchItem } from "../lib/watchlist";
import { CloseIcon } from "./Icons";
import { brandShort } from "./StockBits";

// Phase 4D: the whole picture, not one share.
// Educational and descriptive only. Never ranks, scores or names a share/fund to buy (AGENTS.md §1).

interface Props {
  watchlist: WatchItem[];
  assumedDefaults: boolean;
  notes: Record<string, string>;
  noteDates?: Record<string, string>;
  onOpenCompany?: (ticker: string) => void;
  onClose: () => void;
}

type TabId = "mix" | "foundations" | "costs" | "safety" | "lookback";

const TABS: { id: TabId; label: string }[] = [
  { id: "mix", label: "Your mix" },
  { id: "foundations", label: "Before you start" },
  { id: "costs", label: "Taxes & costs" },
  { id: "safety", label: "Staying safe" },
  { id: "lookback", label: "Look back" },
];

const STAGE_LABEL: Record<LookBackStage, string> = {
  "12m": "12+ months ago",
  "6m": "6+ months ago",
  "3m": "3+ months ago",
  recent: "Saved recently",
  undated: "Saved earlier",
};

const BRAND_BY_TICKER = new Map<string, (typeof BRANDS)[number]>();
for (const b of BRANDS) {
  if (!BRAND_BY_TICKER.has(b.ticker)) BRAND_BY_TICKER.set(b.ticker, b);
}

function labelForTicker(ticker: string): { name: string; company: string; clickable: boolean } {
  const b = BRAND_BY_TICKER.get(ticker);
  if (b) return { name: brandShort(b), company: b.company, clickable: true };
  return { name: ticker, company: ticker, clickable: false };
}

function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function WholePictureSheet({ watchlist, assumedDefaults, notes, noteDates, onOpenCompany, onClose }: Props) {
  const [tab, setTab] = useState<TabId>("mix");
  const closeRef = useRef<HTMLButtonElement>(null);

  const summary = useMemo(() => industryBreakdown(watchlist), [watchlist]);
  const reviewNotes = useMemo(() => lookBackNotes(notes, noteDates), [notes, noteDates]);
  const dueCount = reviewNotes.filter((n) => n.stage === "3m" || n.stage === "6m" || n.stage === "12m").length;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="gz-sheet-backdrop catalog-backdrop" onClick={onClose}>
      <div
        className="catalog-sheet wp-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Big picture guide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="catalog-head">
          <div>
            <h3>The big picture</h3>
            <p className="muted small">Step back from single companies: what your day covers, what it leaves out, costs, safety and your past notes.</p>
          </div>
          <button ref={closeRef} type="button" className="close-btn" aria-label="Close" onClick={onClose}><CloseIcon /></button>
        </div>

        <div className="gz-filters wp-tabs" role="tablist" aria-label="Big picture sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`gz-filter ${tab === t.id ? "on" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.id === "lookback" && dueCount > 0 && <span>{dueCount}</span>}
            </button>
          ))}
        </div>

        <div className="wp-body" role="tabpanel">
          {tab === "mix" && (
            <div className="wp-stack">
              <section className="wp-card">
                <h4>Your day by industry</h4>
                {summary.totalCompanies === 0 ? (
                  <p className="muted small">Pick a few everyday products first to see which spaces your list leans toward.</p>
                ) : (
                  <>
                    <p className="small">
                      {assumedDefaults ? "In this typical-day example" : "In your list"} of <strong>{summary.totalCompanies} {summary.totalCompanies === 1 ? "company" : "companies"}</strong>
                      {summary.top && (
                        <>, <strong>{summary.top.count} ({summary.top.pct.toFixed(0)}%)</strong> {summary.top.count === 1 ? "is" : "are"} in <strong>{summary.top.name}</strong></>
                      )}
                      . Everyday routines naturally lean toward consumer brands and banks because those are the businesses you see most often.
                    </p>
                    <ul className="segs wp-bars">
                      {summary.present.map((s) => (
                        <li key={s.id}>
                          <span className="seg-name">{s.name}</span>
                          <span className="seg-track" aria-hidden="true"><span style={{ width: `${Math.max(2, s.pct)}%` }} /></span>
                          <span className="seg-num">{s.count} · {s.pct.toFixed(0)}%</span>
                        </li>
                      ))}
                    </ul>
                    {summary.missing.length > 0 && (
                      <p className="muted small">
                        Not in this list from Usefolio’s categories: {summary.missing.map((m) => m.name).join(", ")}.
                      </p>
                    )}
                    <p className="fine-print">
                      Spreading money across unrelated industries means one bad spell—like higher fuel costs, tighter loans, or weaker consumer spending—does not hit everything at once.
                    </p>
                  </>
                )}
              </section>

              <section className="wp-card">
                <h4>What your day does not show</h4>
                <p className="muted small">A large part of India’s listed market sells to factories, power grids and governments rather than shoppers.</p>
                <div className="wp-grid">
                  {MISSING_INDUSTRIES.map((item) => (
                    <div key={item.name} className="wp-mini">
                      <strong>{item.name}</strong>
                      <p className="small">{item.note}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === "foundations" && (
            <div className="wp-stack">
              <section className="wp-card">
                <h4>Before the first share</h4>
                <p className="muted small">Shares work best after the basics are steady. Nothing here is scored or saved—just four questions to ask yourself first.</p>
                <div className="wp-grid">
                  {BEFORE_FIRST_SHARE.map((item) => (
                    <div key={item.title} className="wp-mini">
                      <strong>{item.title}</strong>
                      <p className="small">{item.body}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="wp-card">
                <h4>Index funds: the other way to own companies</h4>
                <p className="muted small">You do not have to research individual everyday brands to own a slice of Indian businesses.</p>
                <div className="wp-grid">
                  {INDEX_FUND_POINTS.map((item) => (
                    <div key={item.title} className="wp-mini">
                      <strong>{item.title}</strong>
                      <p className="small">{item.body}</p>
                    </div>
                  ))}
                </div>
                <p className="fine-print">Educational overview only. Usefolio never names a specific fund, ETF or share to buy.</p>
              </section>
            </div>
          )}

          {tab === "costs" && (
            <div className="wp-stack">
              <section className="wp-card">
                <h4>Taxes and charges on Indian equity delivery</h4>
                <p className="muted small">
                  Buying and selling listed shares on NSE/BSE is never completely free. Even a ₹0-brokerage trade pays statutory taxes and small fees.
                </p>
                <div className="wp-table-wrap">
                  <table className="compare-table wp-cost-table">
                    <thead>
                      <tr>
                        <th scope="col">Charge</th>
                        <th scope="col">Rate</th>
                        <th scope="col">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {DELIVERY_COSTS.map((c) => (
                        <tr key={c.label}>
                          <th scope="row">
                            {c.label}
                            <span className="wp-row-note">{c.note}</span>
                          </th>
                          <td><strong>{c.rate}</strong></td>
                          <td>{c.when}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="fine-print">
                  Rates checked on {COSTS_CHECKED_ON} for standard Indian resident individual equity-delivery trades. Tax slabs, exchange charges and broker fees can change—confirm with your broker’s contract note or a qualified tax adviser.
                </p>
              </section>
            </div>
          )}

          {tab === "safety" && (
            <div className="wp-stack">
              <section className="wp-card wp-alert">
                <h4>{SEBI_FO_STUDY.title}</h4>
                <div className="wp-stat-row">
                  <div className="wp-stat">
                    <strong>{SEBI_FO_STUDY.overallLossPct}</strong>
                    <span>lost money (FY26)</span>
                  </div>
                  <div className="wp-stat">
                    <strong>{SEBI_FO_STUDY.under30LossPct}</strong>
                    <span>under age 30 lost money</span>
                  </div>
                  <div className="wp-stat">
                    <strong>{SEBI_FO_STUDY.aggregateLoss}</strong>
                    <span>net individual losses</span>
                  </div>
                </div>
                <p className="small">{SEBI_FO_STUDY.summary}</p>
                <p className="fine-print">
                  Released {SEBI_FO_STUDY.published}.{" "}
                  <a href={SEBI_FO_STUDY.url} target="_blank" rel="noreferrer">Read SEBI’s study (PDF)</a>
                </p>
              </section>

              <section className="wp-card">
                <h4>Common traps to watch for</h4>
                <div className="wp-grid">
                  {SAFETY_RED_FLAGS.map((item) => (
                    <div key={item.title} className="wp-mini">
                      <strong>{item.title}</strong>
                      <p className="small">{item.body}</p>
                    </div>
                  ))}
                </div>
                <p className="links wp-links">
                  {SEBI_LINKS.map((link) => (
                    <a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
                  ))}
                </p>
              </section>
            </div>
          )}

          {tab === "lookback" && (
            <div className="wp-stack">
              <section className="wp-card">
                <h4>Look back at your own notes</h4>
                <p className="muted small">
                  Notes you write on any company stay only in this browser. Revisiting them after 3, 6 or 12 months helps you check your reasoning—what actually changed in the business, not just the share price.
                </p>
                {reviewNotes.length === 0 ? (
                  <p className="small wp-empty">
                    No saved notes yet. Open any company, expand “Quick check &amp; personal note”, and jot down what stood out to you.
                  </p>
                ) : (
                  <ul className="wp-notes">
                    {reviewNotes.map((item) => {
                      const info = labelForTicker(item.ticker);
                      const isDue = item.stage === "3m" || item.stage === "6m" || item.stage === "12m";
                      return (
                        <li key={item.ticker} className={`wp-note-item ${isDue ? "due" : ""}`}>
                          <div className="wp-note-head">
                            <div>
                              <strong>{info.company}</strong>
                              {info.company !== info.name && <span className="muted small"> · {info.name}</span>}
                            </div>
                            <span className={`wp-stage ${isDue ? "due" : ""}`}>
                              {STAGE_LABEL[item.stage]}
                              {item.savedOn ? ` · ${fmtDate(item.savedOn)}` : ""}
                            </span>
                          </div>
                          <p className="small wp-note-text">{item.text}</p>
                          <div className="wp-note-foot">
                            <span className="muted small">
                              {isDue
                                ? "Ask yourself: did the business reason behind this note hold up, or only the share price?"
                                : item.ageDays != null
                                  ? `Check back in ${Math.max(1, 90 - item.ageDays)} days for your 3-month look-back.`
                                  : "Edit and save this note to stamp today’s date for future look-backs."}
                            </span>
                            {info.clickable && onOpenCompany && (
                              <button type="button" className="gz-link small-btn" onClick={() => { onClose(); onOpenCompany(item.ticker); }}>
                                Open company →
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>

        <p className="fine-print wp-foot">
          For learning only. Not investment or tax advice. Nothing here recommends any share, fund or trade.
        </p>
      </div>
    </div>
  );
}
