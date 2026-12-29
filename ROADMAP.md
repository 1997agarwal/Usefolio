# Usefolio Roadmap

Usefolio is "Invest in what you use." It starts from the products a beginner uses every day and shows the listed companies behind them. It explains the numbers in plain language. It never tells anyone what to buy or sell.

Status key: **[x]** built in the repo, **[ ]** not started or not finished.

---

## Phase 1: Onboarding and your day (built)

### Account and onboarding
- [x] Sign up and log in (browser-only demo, passwords hashed with SHA-256; not secure storage)
- [x] Welcome screen, then five routine steps: morning, noon, evening, daily, miscellaneous
- [x] Every step is optional, with a "Skip this step" button
- [x] Review screen with "Change" links back to any step
- [x] Skip everything: a typical day is assumed and labelled as such on the dashboard
- [x] Edit the routine at any time

### Your day (home page)
- [x] Tabs for each part of the day, showing only the parts the user picked
- [x] One row per company: share price, P/E, a P/E bar against its category median, and five years of profit
- [x] Company detail popup: share price and size, P/E, debt-to-equity, return on equity, profit margin, profit by year
- [x] Plain-language explanation under each number
- [x] Warnings for misleading numbers: negative equity, big profit swings, very low or very high P/E
- [x] 12-month share price chart (weekly closes)
- [x] Competitors section: P/E of each listed competitor side by side with the company's own
- [x] Your own tag (Track, Hold, Buy, Sell), saved in the browser. The app never sets or recommends a tag.
- [x] Disclaimer on every dashboard screen

### Data
- [x] Fundamentals and 12 months of weekly prices for all 50 companies, from `scripts/fetch_fundamentals.py` (yfinance)
- [x] Non-INR reporters converted to rupees, with the rate and currency recorded
- [x] Missing values shown as "n/a", never guessed
- [x] 50 brands across 8 categories, each mapped to a listed company (with competitors)

### Repository
- [x] MIT LICENSE
- [x] AGENTS.md, CLAUDE.md, CONTRIBUTING.md, README.md
- [x] Build passes (`npm run build`)

---

## Phase 2: Data you can trust

- [ ] Check every NSE ticker against NSE. Eternal, Tata Consumer and others are not yet verified. Record the date of each check.
- [ ] Commit `package-lock.json` once `npm install` runs with normal network access
- [ ] Match competitors by explicit company link instead of name, so every competitor we track is linked (today some, such as Dabur Red and Pepsodent, are listed as not tracked)
- [ ] Daily data refresh with a scheduled GitHub Action that commits the updated JSON. Show the date of the last refresh on the page.
- [ ] Automatic check that fails the refresh when too many tickers return no data
- [ ] Add a unit test for the matching in `src/lib/peers.ts` and the warnings in `src/lib/fundamentals.ts`

## Phase 3: Learning support

- [ ] "What is this number?" tooltips on every metric
- [ ] A short checklist before any decision: profit trend, debt, valuation, what could go wrong
- [ ] Company page: what it sells, its main competitors and who its customers are
- [ ] Compare two or more companies in the same category on one screen
- [ ] Price chart with a choice of 1 month, 6 months and 12 months

## Phase 4: Accounts and publishing

- [ ] Server-side accounts with proper password storage (needs a backend, so this is a decision to make first)
- [ ] Deploy to GitHub Pages and put the live link in the README
- [ ] Screenshots and a short demo video for the portfolio

## Before public launch

- [ ] Legal review of the wording with a SEBI-registered adviser. The tags, the "typical day" wording and the competitor comparison must all be reviewed.
- [ ] Decide whether the user-set tags stay in the product at all, after that review
- [ ] Review the Yahoo Finance data terms. The data is unofficial and not licensed for redistribution. Decide whether to keep it, switch sources, or keep it for personal use only.

---

## Out of scope for now

- Buy, sell or hold advice, or any app-generated rating for a stock
- Personal portfolio tracking and trading
- Paid data APIs
