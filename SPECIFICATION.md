# Master Product Requirements Document (PRD) & Technical Specification

## **Usefolio: Know Who's Behind What You Use**
> **Tagline:** *"Know who's behind what you use."*  
> **Repository:** [`1997agarwal/Usefolio`](https://github.com/1997agarwal/Usefolio)  
> **Live App:** [harshit.buzz/Usefolio](https://harshit.buzz/Usefolio/)  
> **Author:** Harshit Agarwal ([@1997agarwal](https://github.com/1997agarwal))  
> **Status:** Active — Phases 1 through 4B shipped  
> **License:** MIT Open Source  

---

## 1. Executive Summary & Value Proposition

### 1.1 The Problem
Beginner investors in India face three recurring friction points:
- **Jargon & screener overwhelm:** Blank stock screeners and candlestick charts assume prior knowledge of tickers, sectors, and ratios.
- **Misleading single numbers:** Raw P/E, debt-to-equity, and ROE figures regularly mislead beginners on banks, insurers, loss-makers, cyclical industries, lease-heavy businesses, and companies with one-off profits.
- **Product ≠ entire company:** Buying a share behind a familiar brand (e.g., Sunfeast or Tanishq) often buys unrelated businesses inside the same listed parent.

### 1.2 The Solution
**Usefolio** is a static, client-side educational web app that maps **56 everyday brands across 8 categories** (and **89 NSE-verified listed companies** including rivals) directly from a user's daily routine to plain-English business stories, audited segment splits, period-labelled fundamentals, everyday commodity/fuel prices, side-by-side comparisons, and local-only learning notes.

### 1.3 Non-Goals (By Design)
- Buy, sell, or hold recommendations, scores, ratings, or app-generated rankings.
- Live brokerage integration, real-money trading, or portfolio syncing.
- Third-party runtime API calls from the browser or paid data APIs.
- Copying MCX/IBJA prices or third-party branding/logos.

---

## 2. System Architecture

```
  [ Yahoo Finance (yfinance) ]        [ PPAC Gov. of India ]        [ NSE EQUITY_L.csv ]
               │                                │                            │
               ▼                                ▼                            ▼
   scripts/fetch_fundamentals.py    scripts/fetch_commodities.py   scripts/check_tickers.py
   • 89 NSE tickers                 • Official 4-metro fuel        • Verifies SYMBOL + ISIN
   • INR conversion (fxRateToInr)   • 32 states/UTs via fuel_tax   • Records nse_checked.json
   • P/E & market-cap cross-check   • Gold/silver/crude estimates  • Flags renames/mismatches
   • Cash flow, dividends, splits   • 2 NSE metal reference funds
               │                                │
               └───────────────┬────────────────┘
                               ▼
                 public/data/*.json (committed snapshots)
        fundamentals.json                    commodities.json
                               │
                               ▼
            GitHub Actions CI/CD (.github/workflows/)
   • refresh-data.yml: weekdays 17:07 IST -> fetch -> commit -> trigger deploy
   • deploy.yml: npm install -> npm test -> npm run build -> GitHub Pages
                               │
                               ▼
         Static React 18 + TypeScript (strict) + Vite 6 SPA
   • Zero runtime third-party requests (fetches ./data/*.json only)
   • State persisted locally in browser localStorage (no backend)
```

---

## 3. Application Screens & Module Map

| Layer | Files | Responsibility |
|---|---|---|
| **Website** | `index.html`, `how-to-use.html`, `numbers.html`, `about.html`, `privacy.html`, `src/site/` | Plain HTML pages. `vite.config.ts` adds the shared head, header and footer, and keeps only the text that is true with or without accounts. |
| **Entry & state** | `app.html`, `src/main.tsx`, `src/App.tsx` | Screen routing (`onboard` / `edit` → `dashboard`), loading JSON snapshots, persisting `Profile` changes (`tags`, `learned`, `notes`, `checks`, `city`, `selections`). |
| **Guest and account** | `src/lib/account.ts`, `src/lib/cloud.ts`, `src/components/SignUp.tsx`, `src/components/AccountSheet.tsx`, `supabase/schema.sql` | With accounts on, `App.tsx` shows the sign-up screen first (emailed code, 18+), then the onboarding. A guest (`?guest`) sees a typical day that is never saved, and `Locked` blurs the main features and asks them to sign up. Without accounts nothing is locked. "You" shows what is saved, clears the device, and signs out or deletes the account. Signing in joins the two lists of picks. `moveOldAccount` carries over the old email-and-password profiles and deletes the password hashes. |
| **Onboarding** | `src/components/Onboarding.tsx`, `src/data/personas.ts`, `src/data/routines.ts`, `src/data/cities.ts` | Welcome → persona & optional city → editable starter pack → 5 optional routine steps → review. Preserves unsaved edits when previewing a pack (`picksBeforePack`). Empty selections fall back to labelled typical day. |
| **Home feed** | `src/components/GenZFeed.tsx`, `src/components/BrandMark.tsx`, `src/components/StockBits.tsx` | Sticky frosted header, greeting, term-decode progress bar, dismissible *"good product ≠ good share"* card, part-of-day filters, two-pane desktop / card feed mobile layout, `LessonSheet` modal. |
| **Prices around you** | `src/components/Commodities.tsx`, `src/components/CityPicker.tsx`, `src/lib/commodities.ts`, `src/data/commodities.ts` | Horizontal strip + story view for petrol, diesel (official 4 metros + 32 state-tax estimates), gold, silver, and crude (estimated rupee prices, *not MCX*), plus NSE-traded gold/silver reference funds. |
| **Company story** | `src/components/CompanyStory.tsx`, `src/components/BusinessBits.tsx`, `src/components/PriceChart.tsx` | Hero, `1M/6M/12M` weekly chart (day labels on `1M`, partial-history protection), cautions box, 5 Decode tiles (P/B stand-in for financials, P/S for loss-makers), business model, audited segment splits, lender and insurer checks, growth & cash check, ownership, dividends/splits/links, checklist & note, self-set tag, expandable rivals. |
| **Discovery & compare** | `src/components/CatalogSheet.tsx`, `src/components/CompareSheet.tsx`, `src/lib/compare.ts`, `src/lib/peers.ts` | Searchable full catalog of all 56 brands with GitHub issue link; neutral side-by-side comparison of up to 3 unique tickers per category with sticky first column, shared warnings, and source/date footer. |

---

## 4. Data Contracts

### 4.1 `public/data/fundamentals.json`
Generated strictly by `scripts/fetch_fundamentals.py` (never hand-edited):
- Top-level: `generatedAt`, `currency: "INR"`, `unitNote`, `source`, `stocks: Record<string, StockFundamentals>`.
- Per stock: `ticker`, `name`, `price`, `reportedCurrency`, `fxRateToInr`, `marketCapCrore`, `peRatio` (cross-checked against price/profit/share count), `priceToBook`, `priceToSales`, `debtToEquity` (+ `debtToEquitySource`, `leaseShareOfDebt`), `returnOnEquity`, `profitMargin`, `profitLast12mCrore`, `fiscalYearEnd`, `netIncomeCrore`, `revenueCrore`, `operatingCashCrore`, `priceHistory[]` (`{ date, close }`), `dividendLast12m`, `lastSplit`, `nextResults`, `website`, `asOf`, `error`.
- Safety rule: incomplete or failed tickers retain previous complete data and original `asOf`. If fewer than **90%** refresh, nothing is written and the script exits non-zero. A new listing without yearly profit is accepted until Yahoo has it.
- History: years that Yahoo drops are kept from the last file, up to six year-ends (`keep_older_years`).

### 4.1b `public/data/history5y.json`
Written by the same script, and loaded only when someone taps 5Y: `generatedAt`, `source`, `demerged` (ticker to week; older prices are left out) and `series` (weekly closes by ticker). An empty answer keeps the old series. `fundamentals.json` also carries `has5y` and `niftyHistory`.

### 4.2 `public/data/commodities.json`
Generated strictly by `scripts/fetch_commodities.py`:
- Top-level: `generatedAt`, `sources: { fuel, estimates }`, `items` (`petrol`, `diesel`, `gold`, `silver`, `crude`, `fuelByState`).
- Official metro fuel prices (`delhi`, `mumbai`, `chennai`, `kolkata`) check staleness against the **oldest** city date (`check_fuel_fresh`).
- Gold/silver/crude apply daily `INR=X` conversion and dated `IMPORT_DUTY` schedule (`duty_on`). Partial failures preserve prior items while exiting non-zero.

### 4.3 `scripts/nse_checked.json`
Tracks `checkedOn`, `source`, and `{ name, isin }` for all **89** tickers. `check_tickers.py` compares NSE's `EQUITY_L.csv` and `symbolchange.csv` on every weekday refresh using the first 7 ISIN characters to catch silent renames or symbol reuse. `--new` lists shares from the last 100 days for the quarterly ownership check.

### 4.4 Hand-read tables
`src/data/lenders.ts` (bad loans, margin, solvency, retention) and `src/data/owners.ts` (ownership) are typed by a person from the company's own website, each with a date and a link. Tests allow only company domains. Update them every quarter.

### 4.5 Browser `localStorage` Schema (`src/lib/account.ts`)
- `usefolio.name`: first name, optional
- `usefolio.signin`, `usefolio.unsent`: email sign-in, and whether picks still have to be sent
- `usefolio.profile`: `selections[]`, `assumedDefaults`, `completedAt`, `persona?`, `city?`, `tags?`, `learned?`, `notes?` (≤500 chars, deleted when cleared), `checks?` (validated via `knownChecks`), `introSeen?`.
  - A pick is a routine option id, or `add:<brand id>` for a company added from search (`addedPick` in `watchlist.ts`). Added companies are saved to the account like other picks, and changing the starter pack or routine keeps them.

---

## 5. Product, Safety & Data Invariants

1. **No advice or ranking (`AGENTS.md` §1.1):** Neutral copy and colors; no sorting by ratio, no "winner" badges, no checklist score on feed cards.
2. **Explicit tables over fuzzy matching:** Competitor listings (`competitors.ts`), financial tickers (`FINANCIAL_TICKERS`), cyclical industries, company notes (`companyNotes.ts`), business summaries (`business.ts`), and audited segments (`segments.ts`) are all explicit ticker/key maps.
3. **Missing ≠ zero (`AGENTS.md` §1.5):** Rendered as `"n/a"` or `"not available"`. Short histories (`<330d` for 12M, `<150d` for 6M) mark slices `partial` and suppress period `%` changes.
4. **Honest caveats over hidden flaws:** Negative equity, turnaround swings, extreme P/Es, TTM vs. full-year P/E gaps, lease-heavy debt, cyclicality, and sourced one-off profits (auto-expiring when a newer fiscal year lands) trigger plain-language cautions.
5. **Financial-sector exceptions:** Banks, insurers, and lenders hide `debt-to-equity` in favour of **price-to-book** and omit operating cash-flow ratios (`cashCheck` also skips `PAYTM`).
6. **Zero external runtime calls (`AGENTS.md` §2.1):** No third-party fonts, analytics, or live API fetches from the browser.

---

## 6. Design System & Accessibility

- **Brand identity:** a shopping basket with chart bars rising out of it (`public/logo.svg`, shown by `BrandMark.tsx`): teal (`#0d9488` to `#0b5e58`), white and amber (`#fbbf24`). `public/site/logo-180.png` and `preview.png` are made from it.
- **Themes:** Light and dark. `public/theme.js` sets `data-theme` before the page is drawn: the device's setting, or the choice saved in `usefolio.theme`. Every colour is a variable at the top of `src/styles.css`.
- **Background:** faint chart paper that fades out down the page.
- **Home row:** search bar, Compare, then Edit routine, each with its own icon (`SearchBar.tsx`, `Icons.tsx`).
- **Typography:** Native geometric system stack (`"Inter", ui-sans-serif, system-ui, ...`) with zero external font CDN calls.
- **Accessibility & responsiveness:** Wide two-pane layout (`≥900px`) / mobile card feed & full-screen dialogs (`<900px`), `100dvh` fallbacks for mobile toolbars, sticky first column on comparison tables, `:focus-visible` outlines, Escape layering, focus restoration on sheet close, and `prefers-reduced-motion` guards.

---

## 7. Testing & Quality Gates

- **Typecheck & build:** `npm run build` (`tsc --noEmit && vite build`).
- **Frontend/data unit tests:** `npm test` — bundles `tests/core.test.ts` with Vite SSR and runs the tests via Node's built-in test runner covering `brands.ts`, `competitors.ts`, `peers.ts`, `watchlist.ts`, `formatCrore`, `cautionsFor`, `isFinancial`, `lessons.ts`, `fmtDay`, `companyNotes.ts`, `priceRange.ts`, `checklist.ts`, `compare.ts`, `business.ts`, `segments.ts`, `lenders.ts`, and `owners.ts`.
- **Python script tests:** `python -m unittest discover -s scripts` — offline tests for refresh merge/failure thresholds, PPAC fuel parsing, city staleness, tax estimates, payout/split extraction, and ticker verification.
- **CI enforcement:** `deploy.yml` runs `npm test` before `npm run build`. `refresh-data.yml` runs `check_tickers.py`, `fetch_fundamentals.py`, and `fetch_commodities.py` weekdays at 17:07 IST.

---

## 8. Open Risks & Pre-Launch Gates

1. **SEBI 30-day educational price-data circular** (from 1 July 2026): Owner/adviser decision pending on whether prices should be delayed 30 days.
2. **Yahoo Finance redistribution terms:** Unofficial source; review required before public/commercial launch.
3. **SEBI wording review:** Review user tags, starter packs, typical-day framing, and comparisons before public promotion.
4. **Reproducible builds:** Commit `package-lock.json` and switch `deploy.yml` to `npm ci` once network install generates it cleanly.
5. **Switching on email accounts:** built, waiting for the owner's Supabase project and email sender (`docs/ACCOUNTS.md`).
