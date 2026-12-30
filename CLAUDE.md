# CLAUDE.md — Developer and agent guide for Usefolio

Single reference for commands, layout and conventions. For the rules agents must follow, see [AGENTS.md](AGENTS.md). For the product spec and data contracts, see [SPECIFICATION.md](SPECIFICATION.md). For who is working on what, see [HANDOFF.md](HANDOFF.md).

---

## Key commands

```bash
# Install dependencies (Vite, React, TypeScript)
npm install

# Start the dev server (http://localhost:5173 by default)
npm run dev

# Typecheck and build the static site into dist/ (base path "./", for GitHub Pages)
npm run build

# Test the data tables and plain-language helpers (also runs before every deploy)
npm test

# Serve the production build locally
npm run preview
```

### Company data (Python)

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r scripts/requirements.txt

# Writes public/data/fundamentals.json: P/E, debt-to-equity, profit by year, and 12 months of weekly prices
python scripts/fetch_fundamentals.py

# Writes public/data/commodities.json: petrol, diesel, gold, silver and crude
python scripts/fetch_commodities.py

# Compares every ticker with NSE's list of shares. After adding one, read its NSE name and run with --record
# Every quarter, run with --new and read the newest listings: has a product moved to a different company?
python scripts/check_tickers.py
```

The script calls Yahoo Finance once or more per ticker and pauses 1.5 seconds between tickers. It retries on HTTP 429. A full run takes a few minutes. A ticker that fails keeps its previous numbers and `asOf` date. If fewer than 90% refresh, nothing is written and the script exits with an error.

`.github/workflows/refresh-data.yml` runs all three scripts on weekdays at 17:07 IST, commits the JSON to `main` and starts the deploy. **Run `git pull --rebase` before pushing**, because that bot commits to `main`.

```bash
# Tests for the keep-old-numbers and failure rules (no network; run inside the venv because test_dividends_and_split imports pandas)
python -m unittest discover -s scripts
```

---

## Layout

```
Usefolio/
├── index.html, how-to-use.html, numbers.html, about.html, privacy.html   # the website
├── app.html                  # the app
├── vite.config.ts            # shared header and footer for the website pages
├── supabase/                # table and access rules for email accounts, and their test (runs on GitHub)
├── src/
│   ├── main.tsx              # entry point
│   ├── site/                 # styles and small script for the website pages
│   ├── App.tsx               # screen flow: onboard -> home; saves tags and learning progress
│   ├── styles.css            # all styles (one file, plain CSS)
│   ├── components/
│   │   ├── SignUp.tsx        # sign-up screen and sheet, and `Locked`, which blurs features for guests
│   │   ├── AccountSheet.tsx  # "You": name, setup, progress, saved tags and notes, email account, delete
│   │   ├── Onboarding.tsx    # persona, starter pack, five routine steps and review
│   │   ├── GenZFeed.tsx      # home: list + story side by side when wide, card feed on phones
│   │   ├── SearchBar.tsx     # search on the home page; opens the full list too
│   │   ├── BrandRow.tsx      # one search result, with the + that adds it to the routine
│   │   ├── Icons.tsx         # search, compare, routine and theme icons
│   │   ├── CatalogSheet.tsx  # the full list of brands, by category
│   │   ├── BrandMark.tsx     # logo (public/logo.svg) and wordmark
│   │   ├── CompareSheet.tsx  # up to three companies in one category, never ranked
│   │   ├── CompanyStory.tsx  # one company: price chart, numbers to decode, expandable competitors, tag
│   │   ├── BusinessBits.tsx  # company page: how it earns, who its customers are, what is inside, growth and cash, dividends and links
│   │   ├── RiskBits.tsx      # price and risk: biggest fall, Nifty 50, size, what a P/E expects
│   │   ├── WholePictureSheet.tsx # Big picture guide: industry mix, missing industries, index funds, taxes/costs, safety, look-back notes
│   │   ├── MetricHint.tsx    # compact "?" plain-language toggle on metrics outside the 5 decode tiles
│   │   ├── CityPicker.tsx    # state and city dropdown
│   │   ├── Commodities.tsx   # everyday prices: the strip on home and one story each
│   │   ├── PriceChart.tsx    # 1M / 6M / 12M / 5Y weekly price chart
│   │   └── StockBits.tsx     # shared sparkline, avatar and formatting helpers
│   ├── data/
│   │   ├── cities.ts         # states and cities in the picker, official or estimated
│   │   ├── commodities.ts    # plain-language notes and linked companies for each everyday price
│   │   ├── checklist.ts      # what a user can tick as checked; never ticked or scored by the app
│   │   ├── business.ts       # how each company makes money, who its customers are, and what its costs depend on
│   │   ├── wholePicture.ts   # missing industries, index fund explainer, dated delivery costs, safety red flags and SEBI study link
│   │   ├── segments.ts       # share of sales and profit by business, from audited results only
│   │   ├── lenders.ts        # bad loans, margin, solvency: read by hand from company results
│   │   ├── owners.ts         # who owns each company: read by hand from company websites
│   │   ├── companyNotes.ts   # what else is inside a share (facts only, no judging words)
│   │   ├── competitors.ts    # competitor name -> NSE ticker (explicit table)
│   │   ├── lessons.ts        # the five terms users can decode, two stand-ins (P/B, P/S), and the levels
│   │   ├── brands.ts         # products -> listed company, ticker, competitors (the source of truth)
│   │   ├── personas.ts       # who the user is -> starter pack of routine option ids
│   │   └── routines.ts       # routine steps and options, and the typical-day defaults
│   └── lib/
│       ├── account.ts        # what is saved on the device: name, profile, user tags
│       ├── cloud.ts          # email account (Supabase); off without its two settings
│       ├── business.ts       # growth, cash check, bonus and split wording
│       ├── commodities.ts    # loads commodities.json, picks the price for a city
│       ├── watchlist.ts      # routine choices -> companies, grouped by ticker
│       ├── compare.ts        # rows for the comparison table
│       ├── risk.ts           # arithmetic behind RiskBits, and AMFI's size cut-offs
│       ├── wholePicture.ts   # industry mix breakdown and 3/6/12-month look-back note timing
│       ├── priceRange.ts     # cuts the price history to 1, 6 or 12 months
│       ├── peers.ts          # competitor names -> listed companies, using competitors.ts
│       └── fundamentals.ts   # loads the JSON, formats numbers, plain-language cautions
├── scripts/
│   ├── fetch_fundamentals.py # Yahoo Finance -> public/data/fundamentals.json
│   ├── fetch_commodities.py  # PPAC and Yahoo Finance -> public/data/commodities.json
│   ├── fuel_tax.py           # state fuel taxes and the pump price estimate
│   ├── check_tickers.py      # NSE's share list vs brands.ts and competitors.ts
│   ├── nse_checked.json      # NSE name and ISIN of each ticker when last checked by a person
│   ├── test_*.py             # no network
│   └── requirements.txt
└── public/data/*.json        # generated, do not hand-edit
```

---

## Conventions

- **Copy is plain English for a beginner.** Explain a term the first time it appears, and say what a number means, not just its value.
- **Colours are variables** at the top of `src/styles.css`, with a light and a dark value. Never write a colour inside a rule or component, and check every change in both themes.
- **Money in the data is in crore.** Non-INR reporting companies are converted to rupees with the rate stored in `fxRateToInr`.
- **Tags are user data.** `currentTags` converts the old Track/Hold/Buy/Sell labels. They live in the profile (`tags`) and are saved only in the browser.
- **Only email, first name, picks and the product-email choice may go to the server.** Everything else stays in the browser. If that changes, change `privacy.html` first.
- **Label each year's number with its own year** (`yearEndLabel(data, year)`): Yahoo can have newer sales than profit.
- **Prices are corrected for bonus issues and splits, not dividends** (`auto_adjust=False`), so they are the prices people paid.
- **Demergers break a price chart.** The refresh prints "Big weekly fall" when one may have happened. Check the news, then add the week to `DEMERGED_WEEK` in `fetch_fundamentals.py`.
- **Update AMFI's cut-offs in `risk.ts`** every January and July.
- **Starter packs are lists of products, not stock picks.** Never use a persona to say which shares suit someone.
- **Added companies are picks too:** `add:<brand id>` in `selections` (`watchlist.ts`). They are the user's own choice, so a starter pack or a sync never removes them, and the app never suggests one.
- **Gold, silver and crude are estimates:** world price x exchange rate x import duty. Gold and silver also show one NSE-traded fund (`FUNDS`) as a real rupee price to compare with. The duty rates are in `IMPORT_DUTY` in `fetch_commodities.py` and mentioned in `src/data/commodities.ts`. Update both when the government changes them.
- **State fuel tax lives in `scripts/fuel_tax.py`,** next to the exact PPAC wording. If the refresh run fails with "the tax wording changed", update that state's wording and numbers together.
- **Competitors are linked by an explicit table** (`src/data/competitors.ts`), never by fuzzy matching. A name that is not in the table is shown as having no NSE share.
- **Ratios that mislead get a caution,** not a hidden value (see `cautionsFor`). One exception: debt-to-equity is not shown for banks, insurers and lenders (`debtFor`), who get price-to-book instead.
- **One-off profits need a source.** `oneOff` in `companyNotes.ts` names the year it explains and links a report. It disappears when a newer year arrives.
- **Yahoo's P/E and company size are cross-checked** against price, profit and share count (`checked_size`). If nothing agrees, the P/E is "n/a".
- **Business splits come only from audited results** (`segments.ts`), with a link. Check that the parts add up to the totals in the filing. A test does this for some companies. Update them every May.
- **`lenders.ts` and `owners.ts` are read by hand** from the company's own website, never from NSE (its terms forbid it), news or a script. Change the number, date and link together, every quarter.
- **`listedOn` in `companyNotes.ts`** shows a "little history" warning for two years after a listing.
- **Older years are kept** when Yahoo drops them (`keep_older_years`), so growth can reach 5 years.
- **Never show Yahoo's "insider" share as promoter holding.** It is a different number.
- **Adding a company to `brands.ts` needs an entry in `business.ts`.** A test checks this.
- **P/E uses the last 12 months, the charts use full years.** Label the period of every number.
- **Adding a product:** see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Verifying a change

1. `npm test` and `npm run build` must pass.
2. Open the app in a browser, pick a few routine steps, check the part-of-day filters, a company story, its price chart and an expanded competitor. Do this at a wide and a phone width.
3. Check the persona step: pick a starter pack, drop a product, and edit it later from home.
4. Check the everyday prices: change the city, open petrol and gold.
5. Check a user with no routine picks (the typical-day path).

## Known limits

- Email accounts are on for the live site, through the GitHub variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` ([docs/ACCOUNTS.md](docs/ACCOUNTS.md)). A build without them has no login and locks nothing, so check both.
- The screenshots in `public/site/` are taken by hand. Retake them when the app changes a lot.
- Yahoo Finance data is unofficial, can be late, and is not licensed for redistribution.
- Official petrol and diesel prices cover Delhi, Mumbai, Chennai and Kolkata only. Other places are estimates from state tax, usually up to ₹3 low because freight is not included. Ladakh, Lakshadweep, Puducherry, and Dadra and Nagar Haveli and Daman and Diu are left out. There are no MCX prices and no city prices for gold or silver.
- The import duty rates come from news and tax-firm reports, not yet checked against the government notification.
- A renamed share keeps answering on Yahoo with a frozen price. `check_tickers.py` catches this, but only warns if NSE cannot be reached.
