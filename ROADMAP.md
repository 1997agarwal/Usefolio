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
- [x] Fundamentals and 12 months of weekly prices for 80 companies (50 behind the brands, the rest are competitors), from `scripts/fetch_fundamentals.py` (yfinance)
- [x] Non-INR reporters converted to rupees, with the rate and currency recorded
- [x] Missing values shown as "n/a", never guessed
- [x] 50 brands across 8 categories, each mapped to a listed company (with competitors)

### Repository
- [x] MIT LICENSE
- [x] AGENTS.md, CLAUDE.md, CONTRIBUTING.md, README.md
- [x] Build passes (`npm run build`)

---

## Phase 2: Data you can trust

- [x] Check every NSE ticker against NSE. All 79 checked on 29 Dec 2026 (`scripts/nse_checked.json`). One was out of date: ICICI Prudential Life became ICICI Life (`ICICILIFE`) on 23 Oct 2026. Jio now points to Jio Platforms (`JPL`), listed on 28 Oct 2026, instead of Reliance.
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
- [x] A checklist and a private note on each company: profit trend, debt, valuation, what could go wrong. The app never ticks it or scores it.
- [ ] Company page: what it sells, its main competitors and who its customers are
- [x] Compare up to three companies in the same category, with the same warnings as their own pages and no ranking
- [x] Price chart with a choice of 1 month, 6 months and 12 months
- [x] "What's inside this share": the other businesses behind 13 companies
- [x] Browse and search all 50 brands, including ones outside your routine

## Phase 4: Think like an investor

From a market review of the whole app on 29 Dec 2026. The app explains single numbers well. It does not yet explain the business, the risk, or how one share fits with everything else someone owns. Everything here describes. Nothing scores, ranks or suggests a share.

### 4A. Fix numbers that can mislead (do first)
- [ ] **Say which period each number covers.** P/E uses the last 12 months, while the profit bars use financial years. Hindustan Petroleum shows a P/E of 58, but about 5 on its last full year. Label both and explain a large gap.
- [ ] **Warn about cycles.** Oil refiners, carmakers and paint makers can look cheapest when profit is at its peak. Add a note for these industries, from an explicit list.
- [ ] **Give banks, lenders and insurers their own numbers.** HDFC Bank's debt-to-equity of 0.81 leaves out customer deposits, so it looks safer than it should. Hide that ratio for them. Show price-to-book first, then bad loans and interest margin for banks, and claims and solvency for insurers, once a source allows it.
- [ ] **Separate rent from borrowing.** Airlines, restaurants and shops carry long leases that count as debt (IndiGo shows 11.15). Say so on those companies.
- [ ] **Flag one-off profits.** Vi and Tata Motors Passenger Vehicles show very large profits in the latest year. Check the filings and add a sourced note on what caused them.
- [ ] **Explain companies with no P/E.** Loss-making companies such as Swiggy only show "n/a". Say why, and show sales growth and price-to-sales instead.
- [ ] **Check who owns each product, not only the ticker.** `check_tickers.py` confirms a symbol is real, but could not tell us Jio had moved out of Reliance. Look through new NSE listings and demergers every quarter. First to check: Patanjali is marked unlisted, but Patanjali Foods is listed.
- [ ] Add well-known brands now on NSE: OYO (`PRISMOYO`), Lenskart, Meesho, Ather, Ola Electric and Atomberg. New listings need a note that they have little history.
- [ ] Fill in company size where Yahoo has none (TCS, Indian Oil, TVS Motor, Jubilant FoodWorks)

### 4B. Understand the business
- [ ] **"How much of this company is the thing you use?"** You buy Sunfeast biscuits, but an ITC share is also cigarettes, paper and farming. Show each segment's share of sales from the annual report, with a link. This is the most useful idea for this app.
- [ ] **A good product is not always a good share.** One short lesson at the start: you can love the product and still overpay for the company.
- [ ] How the company makes money, in two lines, and what its costs depend on (palm oil, crude, fuel, wages)
- [ ] Cash check: does profit turn into cash? Compare operating cash flow with profit over the years.
- [ ] Growth over 3 and 5 years for sales and profit, not only the latest change
- [ ] Who owns it: promoter, foreign, Indian fund and public holdings, and how much of the promoter's holding is pledged
- [ ] Dividends, bonus issues and splits, and why the price drops on those days
- [ ] Links to the company's results, annual report and NSE announcements, with the next results date

### 4C. Understand price and risk
- [ ] **Biggest fall in the last 12 months,** beside the 12-month change. 58 of our 79 companies fell 20% or more from a high in that time.
- [ ] Compare each share with the Nifty 50 over the same months, so a rise or fall has context
- [ ] P/E next to the company's own 5-year range, not only its rivals
- [ ] "What is this price expecting?" Plain words for how much profit would need to grow for the P/E to look ordinary
- [ ] Large, mid or small company, and what that means for price swings and ease of selling
- [ ] 5-year price history that includes at least one bad market

### 4D. The whole picture, not one share
- [ ] **"Your day by industry."** Show how much of the user's list sits in one industry. A routine leans heavily towards household brands and banks, and leaves out most of the market. Explain why spreading out matters.
- [ ] What your day does not show: power, engineering, metals, chemicals and other companies you never meet as a shopper
- [ ] Index funds explained as the other way to own these companies, without naming a fund to buy
- [ ] Before the first share: emergency savings, costly loans, insurance, and money you will not need for years
- [ ] What it costs: tax on gains, transaction tax, brokerage and other charges, with the date each rate was checked
- [ ] **Staying safe.** Tip groups, guaranteed returns, fake trading apps, and how to check a SEBI registration. Include SEBI's finding that [87.7% of individual F&O traders lost money in FY26](https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1787233506209.pdf), and 89% of those under 30.
- [ ] Look back: show the user's own note again after 3, 6 and 12 months, with what changed in the business. Judge the reasoning, not only the price.

---

## Phase 5: Accounts and publishing

- [ ] Server-side accounts with proper password storage (needs a backend, so this is a decision to make first)
- [x] Deploy to GitHub Pages and put the live link in the README
- [ ] Screenshots and a short demo video for the portfolio

## Before public launch

- [ ] **Decide on 30-day-old prices (owner's decision).** From 1 July 2026, a [SEBI circular](https://www.livelawbiz.com/pdf_upload/2026/05/08/sebi-norms-for-sharing-and-usage-of-price-data-for-educational-purposes-672734.pdf) (HO/47/17/12(11)2025-MRD-POD3/I/11107/2026) says a person engaged solely in education should not use the last 30 days of price data to display a security in a way that indicates its future price, or gives advice or a recommendation. It is addressed to exchanges and registered intermediaries, so whether it covers a free site like this one is unclear. Usefolio shows current prices next to Buy and Sell tags. Ask an adviser. The cautious choice is to show prices 30 days late.
- [ ] Rename the Buy and Sell tags to something that is not a trading call, such as "Curious", "Studying", "I own this" and "Not for me"
- [ ] Legal review of the wording with a SEBI-registered adviser. The tags, the starter packs, the "typical day" wording and the competitor comparison must all be reviewed.
- [ ] Decide whether the user-set tags stay in the product at all, after that review
- [ ] Review the Yahoo Finance data terms. The data is unofficial and not licensed for redistribution. Decide whether to keep it, switch sources, or keep it for personal use only.

---

## Out of scope for now

- Buy, sell or hold advice, or any app-generated rating for a stock
- Personal portfolio tracking and trading
- Paid data APIs
