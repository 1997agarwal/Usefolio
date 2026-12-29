import { useMemo, useState } from "react";
import { BRANDS, CATEGORIES, type Brand, type CategoryId } from "../data/brands";
import { Avatar, brandShort } from "./StockBits";

interface Props {
  routineTickers: ReadonlySet<string>;
  onPick: (brand: Brand) => void;
  onClose: () => void;
}

const SUGGEST_URL =
  "https://github.com/1997agarwal/Usefolio/issues/new?title=Add+brand:+&body=Brand+name:%0AListed+company+(if+known):%0ANSE+ticker+(checked+on+nseindia.com):";

export default function CatalogSheet({ routineTickers, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CategoryId>("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BRANDS.filter((b) => {
      if (category !== "all" && b.category !== category) return false;
      if (!q) return true;
      return (
        b.brand.toLowerCase().includes(q) ||
        b.company.toLowerCase().includes(q) ||
        b.ticker.toLowerCase().includes(q) ||
        b.whatYouUse.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.brand.localeCompare(b.brand));
  }, [query, category]);

  return (
    <div className="gz-sheet-backdrop catalog-backdrop" onClick={onClose}>
      <div
        className="catalog-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Browse all brands"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="catalog-head">
          <div>
            <h3>Browse all {BRANDS.length} brands</h3>
            <p className="muted small">Tap any brand to read the company behind it.</p>
          </div>
          <button type="button" className="gz-link" onClick={onClose}>Close</button>
        </div>

        <input
          type="search"
          className="catalog-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search brand, company, ticker or product…"
          aria-label="Search brands"
          autoFocus
        />

        <div className="gz-filters catalog-cats" role="group" aria-label="Categories">
          <button
            type="button"
            aria-pressed={category === "all"}
            className={`gz-filter ${category === "all" ? "on" : ""}`}
            onClick={() => setCategory("all")}
          >
            All <span>{BRANDS.length}</span>
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              className={`gz-filter ${category === c.id ? "on" : ""}`}
              onClick={() => setCategory(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="catalog-list">
          {results.length === 0 ? (
            <p className="muted small">No brands match "{query}".</p>
          ) : (
            results.map((b) => {
              const inDay = routineTickers.has(b.ticker);
              return (
                <button key={b.id} type="button" className="catalog-row" onClick={() => onPick(b)}>
                  <Avatar ticker={b.ticker} label={brandShort(b)} />
                  <span className="catalog-main">
                    <strong>
                      {b.brand}
                      {inDay && <span className="in-day">In your day</span>}
                    </strong>
                    <small>{b.company} · NSE: {b.ticker}</small>
                  </span>
                  <span className="catalog-arrow" aria-hidden="true">→</span>
                </button>
              );
            })
          )}
        </div>

        <p className="fine-print catalog-foot">
          Missing a brand you use?{" "}
          <a href={SUGGEST_URL} target="_blank" rel="noreferrer">Suggest it on GitHub →</a>
        </p>
      </div>
    </div>
  );
}
