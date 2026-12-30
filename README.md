<p align="center">
  <img src="./public/logo.svg" alt="Usefolio logo" width="72" height="72" />
</p>

<h1 align="center">Usefolio</h1>

<p align="center">
  <strong>Know who's behind what you use.</strong><br />
  Start from everyday brands you already use in India and learn about the listed companies behind them—in plain English.
</p>

<p align="center">
  <a href="https://usefolio.harshit.buzz"><img src="https://img.shields.io/badge/Live_App-usefolio.harshit.buzz-0f766e?style=flat-square" alt="Live App" /></a>
  <img src="https://img.shields.io/badge/React_18-TypeScript-4f46e5?style=flat-square" alt="React 18 + TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-0d9488?style=flat-square" alt="Vite 6" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-334155?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Educational_Only-Not_Advice-92400e?style=flat-square" alt="Educational Only" />
</p>

> **Educational only. Not investment advice.** Usefolio describes numbers and businesses. It never scores, ranks, or tells you to buy, sell, or hold any share.

<p align="center">
  <img src="./docs/screenshots/preview.png" alt="Usefolio live app preview" width="880" />
</p>

---

## Why Usefolio

Beginner investors often hit a wall of candlesticks, jargon, and screeners full of unfamiliar tickers. Usefolio flips the starting point: tick the everyday products in your life—toothpaste, biscuits, food delivery, your bank app, your mobile network, your fuel—and explore the listed Indian companies behind them, with plain-language explanations and honest caveats wherever a ratio can mislead.

---

## What It Does

### 1. Sign Up, or Look Around
- **Sign up with your email** (one-time code, no password, 18+), then tell it about your day. Your picks show up on any device.
- **Look around as a guest:** a typical day and a glimpse of each company, with the main features locked.
- **What leaves the device:** Only the email, first name, picks and one email choice leave the device. Tags and notes stay in your browser (`localStorage`). Your own copy has no login and locks nothing until you connect a Supabase project: see [docs/ACCOUNTS.md](./docs/ACCOUNTS.md).
- **Website** with a how-to guide, data sources and a privacy page, in front of the app.
- **Who are you?** Student, corporate employee, or business owner, plus optional marriage and kids questions to pre-fill an editable starter pack of everyday products—never used to recommend shares.
- **City picker (optional):** Used only to show petrol and diesel prices near you.
- **Five optional routine steps** (morning, noon, evening, daily, miscellaneous) with a review screen and a labelled *typical day* fallback if you skip everything.

### 2. Prices Around You
- **Petrol & diesel:** Official daily Indian Oil pump prices from **PPAC (Government of India)** for Delhi, Mumbai, Chennai, and Kolkata, plus transparent state-tax estimates for **32 states and union territories** (`scripts/fuel_tax.py`).
- **Gold, silver & crude oil:** Estimated rupee prices converted from international futures (clearly labelled **estimate, not MCX**), shown alongside one NSE-traded gold/silver fund as a real rupee reference.
- Each item opens a story with a **1M / 6M / 12M** chart, what moves the price, how the estimate is worked out, and linked listed companies.

### 3. Your Day, Search & Compare
- **Two-pane desktop / card feed mobile** grouped by part of the day, with part filters and a short dismissal card: *a good product is not always a good share*.
- **Light and dark theme:** follows your device until you switch it.
- **Search all 56 brands** from the home page by brand, company, ticker, or product across 8 categories—even outside your routine—with a GitHub link to suggest missing brands.
- **Add any company to your routine** with the + in search or Browse, or from its page. It shows first on the home page under "Added by you".
- **Compare side by side:** Pick up to **3 unique companies** in any category with neutral layout (no winner highlights, no ranking) and the same cautions shown on each company's page.

### 4. Company Story & Decoding
- **1M / 6M / 12M / 5Y price chart** (weekly closes, corrected for bonus issues and splits but not dividends; day labels on `1M`; honest partial-history notice with no fake 12M % on newer listings).
- **5 interactive Decode lessons** with saved progress: **P/E**, **Debt-to-equity** (replaced by **price-to-book** for banks, insurers, and lenders), **Revenue**, **Profit**, and **Return on equity (ROE)**—plus **price-to-sales** and sales growth for loss-making companies.
- **Period labels & "Read these numbers with care":** Every metric names its period. Cautions flag negative equity, profit swings, loss-to-profit turnarounds, extreme P/Es, large gaps between trailing and full-year P/E, lease-heavy debt (showing debt-to-equity with and without leases), cyclical industries, and sourced one-off profits.
- **Separate Revenue & Profit charts** with independent scales and a signed zero baseline for losses.

- **Price and risk:** the biggest fall in 12 months, the change beside the Nifty 50, company size, and what a high P/E expects from future profit. Arithmetic only, never a forecast.

### 5. Understand the Business *(Phase 4B)*
- **How it makes money**, who its customers are, and what its costs depend on for all **56 everyday brands**.
- **What's inside this share:** Business-mix notes for multi-business companies and **audited segment splits** (share of sales and profit, with filing links) for **11 companies** (`ITC`, `HINDUNILVR`, `TITAN`, `ETERNAL`, `SWIGGY`, `TATACONSUM`, `APOLLOHOSP`, `NYKAA`, `BHARTIARTL`, `GODREJCP`, `VBL`).
- **Who owns it:** promoters, Indian funds, foreign funds and everyone else for **13 companies**, and whether promoter shares are pledged. Others link to NSE.
- **Bank and insurer checks:** bad loans and lending margin for 6 banks and lenders, and solvency and customer retention for 2 insurers. Both this and ownership are read by hand from each company's own published results, with the date and a link.
- **Growth & cash check:** 2–5 year average sales/profit growth and operating cash vs. profit (excluded where customer money distorts it: banks, insurers, lenders, `PAYTM`).
- **Dividends, bonus/splits, next results date** (estimates marked), and direct links to the **NSE quote page** (shareholding pattern & filings) and company website.

### 6. The Big Picture *(Phase 4D)*
- **Big picture** sheet on the home page (open to everyone, including guests): **Your day by industry** breakdown, industries your day leaves out, an **index funds** explainer (no fund named), **before the first share** guide, dated Indian equity delivery **taxes & charges**, **staying safe** with SEBI's FY26 F&O study and official verification links, and **Look back** reminders for your own 3/6/12-month notes.

### 7. Personal Learning Tools *(all local, never scored)*
- **Inline `"?"` metric explainers** alongside the 5 decode lessons, on risk metrics, lending/insurance checks, dividends, and every row of the comparison table.
- **Quick check & personal note:** 4 neutral reflection prompts (*Profit trend*, *Debt in context*, *Price vs. profit*, *What could go wrong*) plus a 500-character private note per company (dated locally for 3/6/12-month look-backs).
- **Self-set study tags:** **`Curious`**, **`Studying`**, **`I own this`**, and **`Not for me`** (older `Track / Hold / Buy / Sell` saved tags migrate automatically). Usefolio never assigns or suggests a tag.

---

## Architecture

```
  [ Yahoo Finance (yfinance) ]        [ PPAC Gov. of India ]        [ NSE EQUITY_L.csv ]
               │                                │                            │
               ▼                                ▼                            ▼
   scripts/fetch_fundamentals.py    scripts/fetch_commodities.py   scripts/check_tickers.py
        (89 companies, FX,               (+ scripts/fuel_tax.py)   (name & ISIN guard,
      size/P/E cross-check)                                          nse_checked.json)
               │                                │
               ▼                                ▼
  public/data/fundamentals.json    public/data/commodities.json
               └───────────────┬────────────────┘
                               ▼
              GitHub Actions (.github/workflows/)
     refresh-data.yml (weekdays 17:07 IST) ──► deploy.yml (npm test + build -> Pages)
                               │
                               ▼
        Static React 18 + TypeScript + Vite SPA (no 3P calls for guests)
   Picks/Tags/Notes/Checks ◄──► Browser localStorage
   Email/Name/Picks (optional) ◄──► Supabase, only for people who sign up
```

---

## Run Locally

```bash
npm install
npm run dev      # local dev server (http://localhost:5173)
npm test         # offline unit tests for data tables & helpers (Vite SSR + node:test)
npm run build    # type-check (tsc --noEmit) and production build into dist/
npm run preview  # serve the built dist/
```

### Refreshing Data (Python)

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r scripts/requirements.txt

python scripts/fetch_fundamentals.py      # updates public/data/fundamentals.json
python scripts/fetch_commodities.py       # updates public/data/commodities.json
python scripts/check_tickers.py           # verifies every ticker against NSE's list
python -m unittest discover -s scripts    # offline Python tests (no network)
```

*(Note: `test_fetch_fundamentals.py` includes a payout test that imports `pandas`, so run the Python suite inside the venv with `requirements.txt` installed.)*

---

## Data, Coverage & Guardrails

- **56 brands** across **8 categories** and **89 NSE-verified companies** (`brands.ts` + explicit `competitors.ts` table, checked against NSE's official `EQUITY_L.csv` and recorded in `scripts/nse_checked.json`). Includes recent corporate changes such as **Eternal** (formerly Zomato), **ICICI Life** (`ICICILIFE`, formerly `ICICIPRULI`), **Jio Platforms** (`JPL`), and **Patanjali Foods** (`PATANJALI`), and new listings such as **OYO** (`PRISMOYO`), **Lenskart**, **Meesho** and **Ather**, which carry a "little history" warning for two years.
- **Missing is never zero:** Unavailable values display `"n/a"` or `"not available"`. If a ticker fails during refresh, its previous numbers stay with their original `asOf` date; if fewer than 90% refresh, nothing is overwritten.
- **Unlisted competitors** (e.g., Parle, Amul, PhonePe) are named and marked `(unlisted)` so users know they cannot buy the share. BSE-only competitors (e.g., SpiceJet) are labelled accordingly.
- **Automated weekday refresh:** `.github/workflows/refresh-data.yml` runs weekdays at 17:07 IST after NSE closes, checks tickers, updates JSON files, commits to `main`, and triggers `.github/workflows/deploy.yml`.
- **Sources & licensing:** Company data comes from Yahoo Finance via `yfinance` (unofficial, not licensed for redistribution). Official petrol/diesel prices are credited to **PPAC, Government of India**. MCX and IBJA prices are intentionally not copied.

---

## Documentation

| Document | Purpose |
|---|---|
| [SPECIFICATION.md](./SPECIFICATION.md) | Master PRD, architecture, data contracts, safety invariants, and UI spec |
| [ROADMAP.md](./ROADMAP.md) | Shipped milestones (Phases 1–4C), upcoming work (4D), and launch checklist |
| [AGENTS.md](./AGENTS.md) | Non-negotiable product, data, privacy, and multi-agent review rules |
| [docs/ACCOUNTS.md](./docs/ACCOUNTS.md) | How to turn on email accounts |
| [CLAUDE.md](./CLAUDE.md) | Developer commands, repo layout, conventions, and known limits |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | How to add brands/companies, verify NSE tickers, and submit PRs |
| [HANDOFF.md](./HANDOFF.md) | Active branch coordination log between agents |

---

## Known Limits & Not Yet

- **Guest data lives in one browser:** clearing site data removes picks, tags, notes and learning progress. Tags and notes stay on one device even with an email account.
- **Unlicensed stock data source:** Yahoo Finance terms must be reviewed before any commercial/public launch.
- **SEBI 30-day price-data review:** See [ROADMAP.md](./ROADMAP.md#before-public-launch) for open pre-launch legal and data-delay decisions.
- **No buy/sell recommendations**, trading, or portfolio syncing—by design.

## Disclaimer

Usefolio is for learning only. Company names and numbers are for education. Past performance does not predict future results. Before investing, do your own research or talk to a SEBI-registered investment adviser.

## License

MIT. See [LICENSE](./LICENSE).

---

**Author:** [Harshit Agarwal (@1997agarwal)](https://github.com/1997agarwal) · [harshit.buzz](https://harshit.buzz) · [hello@harshit.buzz](mailto:hello@harshit.buzz)
