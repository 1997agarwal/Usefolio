import { useMemo, useState } from "react";
import { CATEGORIES, type Brand, type CategoryId } from "../data/brands";
import { brandsInCategory, buildCompareRows } from "../lib/compare";
import { cautionsFor, isFinancial, type FundamentalsFile } from "../lib/fundamentals";
import { newListingNote, oneOffFor } from "../data/companyNotes";
import { brandShort } from "./StockBits";
import { CloseIcon } from "./Icons";
import MetricHint from "./MetricHint";

const ROW_HINTS: Record<string, string> = {
  "Share price": "Price of one share on NSE. A lower price does not mean a cheaper company—compare company size and P/E instead.",
  "Last 12 months": "Percentage change in the share price over the past year, excluding dividends.",
  "P/E": "Rupees paid today for ₹1 of yearly profit. Compare only within the same space.",
  "Price-to-sales": "Used when a company made a loss (so P/E does not work). Compares company value with yearly sales.",
  "Price-to-book": "Compares share price with book value (what owners would have left after paying debts). Common for banks and insurers.",
  "Debt-to-equity": "Borrowing divided by owners' equity. Not used for banks, insurers and lenders.",
  ROE: "Return on equity: profit earned per ₹100 of owners' money over the last 12 months.",
  "Profit margin": "How many rupees of profit are kept from every ₹100 of sales.",
  "Company size": "Market cap: share price multiplied by all shares in issue.",
};

interface Props {
  initialCategory?: CategoryId;
  initialTicker?: string;
  fundamentals: FundamentalsFile | null;
  onClose: () => void;
}

const MAX_COMPARE = 3;

function defaultTickersFor(cat: CategoryId, anchor?: string): string[] {
  const unique = uniqueByTicker(brandsInCategory(cat));
  const picked: string[] = [];
  if (anchor && unique.some((b) => b.ticker === anchor)) picked.push(anchor);
  for (const b of unique) {
    if (picked.length >= MAX_COMPARE) break;
    if (!picked.includes(b.ticker)) picked.push(b.ticker);
  }
  return picked;
}

function uniqueByTicker(brands: Brand[]): Brand[] {
  const seen = new Set<string>();
  return brands.filter((b) => {
    if (seen.has(b.ticker)) return false;
    seen.add(b.ticker);
    return true;
  });
}

export default function CompareSheet({ initialCategory, initialTicker, fundamentals, onClose }: Props) {
  const startCategory = initialCategory ?? CATEGORIES[0].id;
  const [category, setCategory] = useState<CategoryId>(startCategory);
  const [selected, setSelected] = useState<string[]>(() => defaultTickersFor(startCategory, initialTicker));

  const pool = useMemo(() => uniqueByTicker(brandsInCategory(category)), [category]);
  const activeBrands = useMemo(
    () => selected.map((t) => pool.find((b) => b.ticker === t)).filter((b): b is Brand => b != null),
    [selected, pool],
  );
  const rows = useMemo(
    () =>
      buildCompareRows(
        activeBrands.map((b) => ({ ticker: b.ticker, data: fundamentals?.stocks[b.ticker] })),
      ),
    [activeBrands, fundamentals],
  );
  // The same warnings as on each company's page.
  const cautions = activeBrands
    .map((b) => ({ brand: b, notes: [...newListingNote(b.ticker), ...cautionsFor(fundamentals?.stocks[b.ticker], b.ticker), ...oneOffFor(b.ticker, fundamentals?.stocks[b.ticker])] }))
    .filter((c) => c.notes.length > 0);
  const hasFinancial = activeBrands.some((b) => isFinancial(b.ticker));

  function switchCategory(next: CategoryId) {
    setCategory(next);
    setSelected(defaultTickersFor(next));
  }

  function toggleTicker(ticker: string) {
    setSelected((prev) => {
      if (prev.includes(ticker)) return prev.filter((t) => t !== ticker);
      if (prev.length >= MAX_COMPARE) return [...prev.slice(1), ticker];
      return [...prev, ticker];
    });
  }

  return (
    <div className="gz-sheet-backdrop catalog-backdrop" onClick={onClose}>
      <div
        className="catalog-sheet compare-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Compare companies in a category"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="catalog-head">
          <div>
            <h3>Compare side by side</h3>
            <p className="muted small">Pick up to {MAX_COMPARE} companies in the same space. No ranking, just the numbers.</p>
          </div>
          <button type="button" className="close-btn" aria-label="Close" onClick={onClose} autoFocus><CloseIcon /></button>
        </div>

        <div className="gz-filters catalog-cats compare-cats" role="group" aria-label="Categories">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              className={`gz-filter ${category === c.id ? "on" : ""}`}
              onClick={() => switchCategory(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="compare-picks" role="group" aria-label="Companies to compare">
          {pool.map((b) => {
            const on = selected.includes(b.ticker);
            return (
              <button
                key={b.ticker}
                type="button"
                aria-pressed={on}
                className={`compare-chip ${on ? "on" : ""}`}
                onClick={() => toggleTicker(b.ticker)}
              >
                {brandShort(b)}
              </button>
            );
          })}
        </div>

        {activeBrands.length >= 3 && <p className="compare-swipe-hint">Swipe sideways to see all {activeBrands.length} companies →</p>}
        <div className="compare-scroll">
          {activeBrands.length < 2 ? (
            <p className="muted small">Pick at least 2 companies above to compare them side by side.</p>
          ) : (
            <table className="versus compare-table">
              <thead>
                <tr>
                  <th scope="col" className="sticky-col"><span className="sr-only">Measure</span></th>
                  {activeBrands.map((b) => (
                    <th key={b.ticker} scope="col">
                      <span>{b.company}</span>
                      <small className="col-ticker">NSE: {b.ticker}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row" className="sticky-col">
                      {r.label}
                      {ROW_HINTS[r.label] && <MetricHint label={r.label} text={ROW_HINTS[r.label]} />}
                      {r.label === "Profit margin" && <small className="row-hint">Profit per ₹100 of sales</small>}
                      {r.label === "Debt-to-equity" && hasFinancial && (
                        <small className="row-hint">Not used for banks, insurers and lenders</small>
                      )}
                    </th>
                    {r.values.map((v, i) => {
                      const cls =
                        r.label === "Last 12 months" && v !== "n/a"
                          ? v.startsWith("-") ? "gz-change down" : "gz-change up"
                          : "";
                      return (
                        <td key={activeBrands[i].ticker} className={cls}>{v}</td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {activeBrands.length >= 2 && cautions.map((c) => (
            <p key={c.brand.ticker} className="gz-caution"><strong>{c.brand.company}:</strong> {c.notes.join(" ")}</p>
          ))}
        </div>

        <p className="fine-print catalog-foot">
          {fundamentals ? `Numbers from ${new Date(fundamentals.generatedAt).toLocaleDateString("en-IN")}, ${fundamentals.source}. ` : ""}
          Numbers cover each listed company as a whole, not just one product. A lower share price does not mean a cheaper company. Not investment advice.
        </p>
      </div>
    </div>
  );
}
