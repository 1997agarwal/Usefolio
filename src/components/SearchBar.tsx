import { useEffect, useRef, useState } from "react";
import { BRANDS, type Brand } from "../data/brands";
import { searchBrands } from "../lib/catalog";
import { SearchIcon } from "./Icons";
import { LockIcon } from "./SignUp";
import { Avatar, brandShort } from "./StockBits";

const PROMPT = "Search a brand, company or product";
const SHOWN = 6;

// The search bar on the home page. Matches drop down as you type, and "Browse all" opens the full list.
export default function SearchBar({ onPick, onBrowse, onLocked }: {
  onPick: (brand: Brand) => void;
  onBrowse: (query: string) => void;
  onLocked?: () => void; // a guest: the bar asks them to sign up
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  if (onLocked) {
    return (
      <div className="gz-search">
        <button type="button" className="gz-search-box" data-tip="Sign up to search" onClick={onLocked}>
          <SearchIcon /><span className="gz-search-text">{PROMPT}</span><LockIcon />
        </button>
      </div>
    );
  }

  const typed = query.trim();
  const matches = typed ? searchBrands(typed) : [];

  function pick(brand: Brand) {
    setOpen(false);
    setQuery("");
    onPick(brand);
  }

  function browse() {
    setOpen(false);
    onBrowse(typed);
    setQuery("");
  }

  return (
    <div className="gz-search" ref={boxRef} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <form className="gz-search-box" role="search" onSubmit={(e) => { e.preventDefault(); if (matches[0]) pick(matches[0]); else browse(); }}>
        <SearchIcon />
        <input
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          placeholder={PROMPT}
          aria-label={PROMPT}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        />
      </form>
      {open && (
        <div className="gz-results">
          {typed && matches.length === 0 && <p className="muted small" role="status">Nothing matches "{typed}".</p>}
          {matches.slice(0, SHOWN).map((b) => (
            <button key={b.id} type="button" className="catalog-row" onClick={() => pick(b)}>
              <Avatar ticker={b.ticker} label={brandShort(b)} />
              <span className="catalog-main"><strong>{b.brand}</strong><small>{b.company} · NSE: {b.ticker}</small></span>
              <span className="catalog-arrow" aria-hidden="true">→</span>
            </button>
          ))}
          <button type="button" className="gz-results-all" onClick={browse}>
            {matches.length > SHOWN ? `See all ${matches.length} matches →` : `Browse all ${BRANDS.length} brands by category →`}
          </button>
        </div>
      )}
    </div>
  );
}
