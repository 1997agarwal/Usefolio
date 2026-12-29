import type { Brand } from "../data/brands";
import { AddIcon, AddedIcon } from "./Icons";
import { Avatar, brandShort } from "./StockBits";

// How each company relates to the person's own list.
export interface MyCompanies {
  inDay: ReadonlySet<string>; // tickers on the home page, from the routine or added
  added: ReadonlySet<string>; // only those added from search, so they can be taken out here
  onToggle: (brand: Brand) => void;
}

// One search result: tap it to read about the company, or use + to add it.
export default function BrandRow({ brand, mine, onOpen }: { brand: Brand; mine: MyCompanies; onOpen: () => void }) {
  const added = mine.added.has(brand.ticker);
  const inDay = mine.inDay.has(brand.ticker);
  return (
    <div className="catalog-row">
      <button type="button" className="catalog-open" onClick={onOpen}>
        <Avatar ticker={brand.ticker} label={brandShort(brand)} />
        <span className="catalog-main">
          <strong>{brand.brand}{inDay && <span className="in-day">{added ? "Added" : "In your day"}</span>}</strong>
          <small>{brand.company} · NSE: {brand.ticker}</small>
        </span>
      </button>
      {(added || !inDay) && (
        <button
          type="button"
          className={`add-btn ${added ? "on" : ""}`}
          aria-pressed={added}
          aria-label={`${added ? "Remove" : "Add"} ${brandShort(brand)} ${added ? "from" : "to"} my routine`}
          title={added ? "Remove from my routine" : "Add to my routine"}
          onClick={() => mine.onToggle(brand)}
        >
          {added ? <AddedIcon /> : <AddIcon />}
        </button>
      )}
    </div>
  );
}
