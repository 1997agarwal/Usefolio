# Usefolio Roadmap

Usefolio is "Invest in what you use." It starts from the products a beginner uses every day and shows the listed companies behind them. It explains the numbers in plain language. It never tells anyone what to buy or sell.

Status key: **[x]** built in the repo, **[ ]** not started or not finished.

---

## Phase 1: Onboarding and your day (built)

### Account and onboarding
- [x] Sign up and log in (browser-only demo, passwords hashed with SHA-256; not secure storage)
- [x] "Who are you?" step (work, plus optional marriage and kids) with a note on why it is asked
- [x] Editable starter pack of products for each of the nine personas
- [x] Welcome screen, then five routine steps: morning, noon, evening, daily, miscellaneous
- [x] Every step is optional, with a "Skip this step" button
- [x] Review screen with "Change" links back to any step
- [x] Skip everything: a typical day is assumed and labelled as such on the home page
- [x] Edit the routine at any time

### Your day (home page)
- [x] Companies grouped by part of the day, with a filter for each part the user picked
- [x] Wide screens: company list on the left, the selected company's story on the right
- [x] Phones: a feed of cards, and the same story opens full-screen
- [x] Company story: price chart, P/E, debt-to-equity, return on equity, and revenue and profit by year
- [x] Tap a number to decode it in plain language. Five terms (P/E, debt-to-equity, profit, revenue, return on equity), with progress saved in the browser
- [x] Warnings for misleading numbers: negative equity, big profit swings, very low or very high P/E
- [x] 12-month share price chart (weekly closes)
- [x] Competitors: P/E bars side by side. Each one expands to compare price, 12-month change, debt, margin and size
- [x] Your own tag (Track, Hold, Buy, Sell), saved in the browser. The app never sets or recommends a tag.
- [x] Disclaimer on every screen with company numbers

### Prices around you
- [x] Petrol and diesel for Delhi, Mumbai, Chennai and Kolkata, from PPAC (Government of India)
- [x] Gold, silver and crude in rupees, estimated from international prices and labelled "not MCX"
- [x] City question in onboarding (optional), and a state and city picker on the home page
- [x] A story for each: 12-month chart, what moves it, how the estimate is worked out, and the listed companies that deal in it

### Data
- [x] Fundamentals and 12 months of weekly prices for 79 companies (50 behind the brands, the rest are competitors), from `scripts/fetch_fundamentals.py` (yfinance)
- [x] Non-INR reporters converted to rupees, with the rate and currency recorded
- [x] Missing values shown as "n/a", never guessed
- [x] 50 brands across 8 categories, each mapped to a listed company (with competitors)

### Repository
- [x] MIT LICENSE
- [x] AGENTS.md, CLAUDE.md, CONTRIBUTING.md, README.md
- [x] Build passes (`npm run build`)

---

## Phase 2: Data you can trust

- [x] Check every NSE ticker against NSE. All 79 checked on 29 Dec 2026 (`scripts/nse_checked.json`). One was out of date: ICICI Prudential Life became ICICI Life (`ICICILIFE`) on 23 Oct 2026.
- [x] Repeat that check with every weekday refresh, so a renamed share turns the run red
- [x] A real rupee price beside the gold and silver estimates: one NSE-traded fund for each
- [ ] Commit `package-lock.json` once `npm install` runs with normal network access
- [x] Link competitors to listed companies with an explicit table instead of name matching
- [x] Weekday data refresh with a scheduled GitHub Action that commits the updated JSON. Each company shows the date of its numbers.
- [ ] MCX prices, and gold and silver by city (MCX and IBJA do not allow their prices to be copied without permission or a paid licence)
- [x] Petrol and diesel estimates for 32 states and territories, from official state tax rates
- [ ] Official city prices beyond the four metros (needs a source that allows it)
- [ ] Check the gold and silver import duty against the government notification
- [x] Automatic check that fails the refresh when too many tickers return no data
- [x] A note that debt-to-equity works differently for banks, insurers and lenders
- [x] Unit tests (`npm test`, run before every deploy) for the competitor links in `src/data/competitors.ts` and the warnings in `src/lib/fundamentals.ts`

## Phase 3: Learning support

- [ ] "What is this number?" tooltips on every metric
- [ ] A short checklist before any decision: profit trend, debt, valuation, what could go wrong
- [ ] Company page: what it sells, its main competitors and who its customers are
- [ ] Compare two or more companies in the same category on one screen
- [x] Price chart with a choice of 1 month, 6 months and 12 months
- [x] "What's inside this share": the other businesses behind 13 companies
- [x] Browse and search all 50 brands, including ones outside your routine

## Phase 4: Accounts and publishing

- [ ] Server-side accounts with proper password storage (needs a backend, so this is a decision to make first)
- [x] Deploy to GitHub Pages and put the live link in the README
- [ ] Screenshots and a short demo video for the portfolio

## Before public launch

- [ ] Legal review of the wording with a SEBI-registered adviser. The tags, the starter packs, the "typical day" wording and the competitor comparison must all be reviewed.
- [ ] Decide whether the user-set tags stay in the product at all, after that review
- [ ] Review the Yahoo Finance data terms. The data is unofficial and not licensed for redistribution. Decide whether to keep it, switch sources, or keep it for personal use only.

---

## Out of scope for now

- Buy, sell or hold advice, or any app-generated rating for a stock
- Personal portfolio tracking and trading
- Paid data APIs
