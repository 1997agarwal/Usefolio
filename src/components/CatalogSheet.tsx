import { useMemo, useState } from "react";
import { BRANDS, CATEGORIES, type Brand, type CategoryId } from "../data/brands";
import { searchBrands } from "../lib/catalog";
import BrandRow, { type MyCompanies } from "./BrandRow";
import { CloseIcon } from "./Icons";

interface Props {
  initialQuery: string;
  mine: MyCompanies;
  onPick: (brand: Brand) => void;
  onClose: () => void;
}

const SUGGEST_URL =
  "https://github.com/1997agarwal/Usefolio/issues/new?title=Add+brand:+&body=Brand+name:%0AListed+company+(if+known):%0ANSE+ticker+(checked+on+nseindia.com):";

export default function CatalogSheet({ initialQuery, mine, onPick, onClose }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<"all" | CategoryId>("all");

  const results = useMemo(() => searchBrands(query, category), [query, category]);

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
            <p className="muted small">Tap a brand to read about its company, or + to add it to your routine.</p>
          </div>
          <button type="button" className="close-btn" aria-label="Close" onClick={onClose}><CloseIcon /></button>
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
            results.map((b) => <BrandRow key={b.id} brand={b} mine={mine} onOpen={() => onPick(b)} />)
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
