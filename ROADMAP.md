# Usefolio Roadmap

Usefolio is "Know who's behind what you use." It starts from the products a beginner uses every day and shows the listed companies behind them. It explains the numbers in plain language. It never tells anyone what to buy or sell.

Status key: **[x]** built in the repo, **[ ]** not started or not finished.

---

## Phase 1: Onboarding and your day (built)

### Account and onboarding
- [x] Sign up with an email code before the onboarding, or look around as a guest with the main features locked (replaced the browser-only email and password on 29 Dec 2026)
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
- [x] Your own tag (Curious, Studying, I own this, Not for me), saved in the browser. The app never sets or recommends a tag.
- [x] Disclaimer on every screen with company numbers

### Prices around you
- [x] Petrol and diesel for Delhi, Mumbai, Chennai and Kolkata, from PPAC (Government of India)
- [x] Gold, silver and crude in rupees, estimated from international prices and labelled "not MCX"
- [x] City question in onboarding (optional), and a state and city picker on the home page
- [x] A story for each: 12-month chart, what moves it, how the estimate is worked out, and the listed companies that deal in it

### Data
- [x] Fundamentals and 12 months of weekly prices for 89 companies (56 behind the brands, the rest are competitors), from `scripts/fetch_fundamentals.py` (yfinance)
- [x] Non-INR reporters converted to rupees, with the rate and currency recorded
- [x] Missing values shown as "n/a", never guessed
- [x] 56 brands across 8 categories, each mapped to a listed company (with competitors)

### Repository
- [x] MIT LICENSE
- [x] AGENTS.md, CLAUDE.md, CONTRIBUTING.md, HANDOFF.md, README.md, SPECIFICATION.md
- [x] Build passes (`npm run build`)

---

## Phase 2: Data you can trust

- [x] Check every NSE ticker against NSE. All 89 checked on 29 Dec 2026 (`scripts/nse_checked.json`). ICICI Prudential Life became ICICI Life (`ICICILIFE`) on 23 Oct 2026, Jio now points to Jio Platforms (`JPL`, listed 28 Oct 2026), and Patanjali links to Patanjali Foods (`PATANJALI`).
- [x] Repeat that check with every weekday refresh, so a renamed share turns the run red
- [x] A real rupee price beside the gold and silver estimates: one NSE-traded fund for each
- [x] Commit `package-lock.json` (generated cleanly and verified with `npm ci --dry-run`)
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

- [x] "What is this number?" tooltips on every metric
- [x] A checklist and a private note on each company: profit trend, debt, valuation, what could go wrong. The app never ticks it or scores it.
- [x] Company page: what it sells, its main competitors and who its customers are
- [x] Compare up to three companies in the same category, with the same warnings as their own pages and no ranking
- [x] Price chart with a choice of 1 month, 6 months and 12 months
- [x] "What's inside this share": the other businesses behind 16 companies
- [x] Browse and search all 56 brands, including ones outside your routine

## Phase 4: Think like an investor

From a market review of the whole app on 29 Dec 2026. The app explains single numbers well. It does not yet explain the business, the risk, or how one share fits with everything else someone owns. Everything here describes. Nothing scores, ranks or suggests a share.

### 4A. Fix numbers that can mislead (do first)
- [x] **Say which period each number covers.** Every tile names its period. When the last 12 months and the last full year give very different P/Es (Hindustan Petroleum: 58 and about 5), the page quotes both.
- [x] **Warn about cycles.** Oil refiners, vehicle makers, airlines and hotels carry a note, from an explicit list. Paint makers were left out: their costs move with crude, but their sales are steadier.
- [x] **Give banks, lenders and insurers price-to-book** instead of debt-to-equity, which leaves out customer deposits.
- [x] **Bad loans and lending margin for banks and lenders, solvency and customer retention for insurers.** Read by hand from each company's own results, with the date and a link (`src/data/lenders.ts`): HDFC Bank, ICICI Bank, SBI, Kotak, Bajaj Finance, SBI Card, LIC and HDFC Life. Update every quarter.
- [ ] The same for Star Health, plus claims figures for insurers (its website did not answer on 29 Dec 2026), and lending margin for Bajaj Finance and SBI Card
- [x] **Separate rent from borrowing.** Where at least half of a large debt figure is leases, the page says so and gives debt-to-equity without them (IndiGo: 11.15, about 0.2 without).
- [x] **Flag one-off profits.** Sourced notes for Vi, Tata Motors Passenger Vehicles and Hindustan Unilever. Each disappears when a newer year arrives.
- [x] **Explain companies with no P/E.** Loss-making companies show price-to-sales and sales growth, and say why.
- [x] **Check who owns each product, not only the ticker.** `check_tickers.py` confirms a symbol is real, but could not tell us Jio had moved out of Reliance. `python scripts/check_tickers.py --new` now lists the newest shares and any that look like a rival we call unlisted. First check done on 29 Dec 2026: none of those rivals has listed. **Next check: end of March 2027.**
- [x] Add well-known brands now on NSE: OYO (`PRISMOYO`), Lenskart, Meesho, Ather, Ola Electric and Atomberg. Shares listed in the last two years warn that they have little history.
- [ ] More everyday names that have listed: Urban Company, Groww, Milky Mist, Rentomojo and Snapdeal (AceVector)
- [x] Fill in company size where Yahoo has none, and cross-check Yahoo's P/E and size (it had Varun Beverages' P/E at 144 instead of about 40, and LIC at half its size)

### 4B. Understand the business
- [x] **"How much of this company is the thing you use?"** Share of sales and profit for each part of 11 companies, from their audited results, with links: ITC, Hindustan Unilever, Titan, Eternal, Swiggy, Tata Consumer, Apollo Hospitals, Nykaa, Airtel, Godrej Consumer and Varun Beverages (sales only). For ITC, cigarettes are 41% of sales but 82% of profit.
- [ ] The same split for Jubilant FoodWorks (its results for the year to March 2026 were not found on its website), and an update of all splits every May. Reliance is only shown as a rival, so it has no company page to put a split on.
- [x] **A good product is not always a good share.** A short card on home, shown until the user closes it.
- [x] How each of the 56 companies makes money, and what its costs depend on
- [x] Cash check: how much of each ₹100 of profit came in as cash. Left out for banks, insurers, lenders and Paytm, because customers' money moves the figure.
- [x] Average yearly growth in sales and profit, over the 2 to 4 years we have
- [ ] Growth over 5 years. Yahoo only has about four years, so the refresh now keeps older years when Yahoo drops them. Most companies reach 5 years of growth in May 2028, without more work.
- [x] **Who owns it:** promoters, Indian funds, foreign funds and everyone else, and whether promoter shares are pledged, for 13 companies. Read by hand from each company's own website, with the date and a link (`src/data/owners.ts`). Yahoo's figure is not promoter holding, and NSE's terms do not allow copying it.
- [ ] Ownership for the other 43 companies, and an update every quarter. The rest link to NSE.
- [x] Dividends, bonus issues and splits, and why the price drops on those days
- [x] Links to the NSE page (filings, announcements, owners) and the company website, with the next results date. Dates are marked as estimates when they are.

### 4C. Understand price and risk
- [x] **Biggest fall in the last 12 months,** beside the 12-month change (weekly closes; new listings show since listing).
- [x] Compare each share with the Nifty 50 over the same months, so a rise or fall has context
- [ ] P/E next to the company's own 5-year range, not only its rivals
- [x] "What is this price expecting?" Plain words for how much profit would need to grow for the P/E to reach 20 at today's price
- [x] Large, mid or small company, and what that means for price swings and ease of selling (AMFI's June 2026 cut-offs)
- [x] 5-year price history that includes at least one bad market

### 4D. The whole picture, not one share
- [x] **"Your day by industry."** Show how much of the user's list sits in one industry. A routine leans heavily towards household brands and banks, and leaves out most of the market. Explain why spreading out matters.
- [x] What your day does not show: power, engineering, metals, chemicals and other companies you never meet as a shopper
- [x] Index funds explained as the other way to own these companies, without naming a fund to buy
- [x] Before the first share: emergency savings, costly loans, insurance, and money you will not need for years
- [x] What it costs: tax on gains, transaction tax, brokerage and other charges, with the date each rate was checked
- [x] **Staying safe.** Tip groups, guaranteed returns, fake trading apps, and how to check a SEBI registration. Include SEBI's finding that [87.7% of individual F&O traders lost money in FY26](https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1787233506209.pdf), and 89% of those under 30.
- [x] Look back: show the user's own note again after 3, 6 and 12 months, with what changed in the business. Judge the reasoning, not only the price.

---

## Phase 5: Accounts and publishing

- [x] Sign up first, then onboarding. Guests see a glimpse (owner's decision, 29 Dec 2026). Old saved picks carry over
- [x] Website: home, how it works, data sources, about, privacy
- [x] Light and dark theme, and a search bar, Compare and Edit routine on the home page
- [x] Add any company to your routine from search, Browse or its page, and remove it the same way
- [x] New icon: a shopping basket with chart bars, for everyday products and stocks
- [x] New tagline
- [x] Email accounts built: one-time code, no password, 18+, delete my account
- [x] Switch on email accounts, with Supabase in Mumbai and Resend for the codes: [docs/ACCOUNTS.md](docs/ACCOUNTS.md)
- [ ] Try it with a small group first
- [x] Deploy to GitHub Pages and put the live link in the README
- [x] Screenshots on the website
- [ ] A short demo video

## Before public launch

- [ ] Decide whether to keep Cloudflare's visit counter. It is switched on in the Cloudflare account for harshit.buzz, not in this code. If it goes, update `privacy.html`.
- [x] Privacy page: private contact address
- [ ] Get the privacy page reviewed under the DPDP law
- [ ] **Decide on 30-day-old prices (owner's decision, left for later on 29 Dec 2026).** From 1 July 2026, a [SEBI circular](https://www.livelawbiz.com/pdf_upload/2026/05/08/sebi-norms-for-sharing-and-usage-of-price-data-for-educational-purposes-672734.pdf) (HO/47/17/12(11)2025-MRD-POD3/I/11107/2026) says a person engaged solely in education should not use the last 30 days of price data to display a security in a way that indicates its future price, or gives advice or a recommendation. It is addressed to exchanges and registered intermediaries, so whether it covers a free site like this one is unclear. Usefolio shows current prices. (Its Buy and Sell tags were renamed on 29 Dec 2026.) Ask an adviser. The cautious choice is to show prices 30 days late.
- [x] Rename the Buy and Sell tags to something that is not a trading call: "Curious", "Studying", "I own this" and "Not for me"
- [ ] Legal review of the wording with a SEBI-registered adviser. The tags, the starter packs, the "typical day" wording and the competitor comparison must all be reviewed.
- [ ] Decide whether the user-set tags stay in the product at all, after that review
- [ ] **Ask NSE for written permission.** Its [terms of use](https://www.nseindia.com/nse-terms-of-use) forbid automated collection, copying and even linking without permission. Usefolio downloads its public list of shares every weekday to check tickers, links to its share pages, and links to some filings it hosts. Ask, or replace these with company pages.
- [ ] Review the Yahoo Finance data terms. The data is unofficial and not licensed for redistribution. Decide whether to keep it, switch sources, or keep it for personal use only.

---

## Out of scope for now

- Buy, sell or hold advice, or any app-generated rating for a stock
- Personal portfolio tracking and trading
- Paid data APIs
