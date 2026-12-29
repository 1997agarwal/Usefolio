# Usefolio

> **Invest in what you use.**

**Live app:** https://harshit.buzz/Usefolio/

Usefolio helps beginner investors start from products they already use. Tick the
everyday brands in your life (toothpaste, biscuits, your bank app, your mobile
network, your bike). Usefolio shows the listed Indian companies behind them,
what each company does, who its competitors are, and what key numbers such as
P/E, profit, debt and return on equity mean in plain language.

**Educational only. Not investment advice.**

## What it does (phase 1)

1. **Create an account** (saved in your browser for now).
2. **Who are you?** Student, corporate employee or business owner, plus optional questions on marriage and kids. The answers pick a starter pack of everyday products and stay in your browser. They are not used to judge which shares suit you. You can also add your city, used only for petrol and diesel prices.
3. **Edit the pack,** or skip it and pick products yourself in five steps: morning, noon, evening, daily and miscellaneous. If you skip everything, we assume a typical day that you can edit.
4. **Prices around you:** petrol and diesel where you live (official prices for Delhi, Mumbai, Chennai and Kolkata, and estimates from state tax for the rest of India's major cities), plus estimated gold, silver and crude prices in rupees, with 12-month charts and what moves each one. The estimates are not MCX prices.
5. **Your day:** the companies behind your routine, grouped by part of the day. On a wide screen the list sits on the left and the selected company on the right. On a phone it is a feed of cards.
6. **Each company** shows its share price chart, P/E, debt-to-equity, revenue, profit and return on equity. Tap a number to decode it in plain words. Each number says which period it covers, and a "Read these numbers with care" box explains anything that can mislead. Banks, insurers and lenders show price-to-book instead of debt-to-equity. Each page also explains how the company makes money, how much of it is the product you use, whether profit turns into cash, and when the next results are due.
7. **Competitors** sit below, and each one expands into a side-by-side comparison.

Numbers come from `scripts/fetch_fundamentals.py` (Yahoo Finance via `yfinance`) and are stored in `public/data/fundamentals.json`.

## Not yet

- Real accounts with a server (the current login lives only in this browser).
- Buy or sell recommendations, by design.

## Run locally

```bash
npm install
npm run dev      # local dev server
npm test         # data tables and plain-language helpers
npm run build    # type-check and production build into dist/
npm run preview  # serve the built dist/
```

## Deploy

Every push to `main` builds the app and publishes it to GitHub Pages
(`.github/workflows/deploy.yml`).

## Data

- The brand-to-company map lives in `src/data/brands.ts`, and competitor tickers in `src/data/competitors.ts`. Both are hand-curated.
- Starter packs live in `src/data/personas.ts`. They are hand-made guesses about products, not stock picks.
- Routine options and the default "typical day" live in `src/data/routines.ts`.
- Numbers refresh automatically on weekday evenings (India time), after NSE closes (`.github/workflows/refresh-data.yml`). If Yahoo fails for a company, its last good numbers stay, with their own date.
- Refresh by hand with `python scripts/fetch_fundamentals.py` (needs `pip install -r scripts/requirements.txt`).
- Petrol and diesel prices are published by the Petroleum Planning & Analysis Cell (PPAC), Government of India. Gold, silver and crude are our estimates from international prices (`scripts/fetch_commodities.py`). Gold and silver also show a fund that trades on NSE, as a real rupee price to compare with. MCX prices are not used, because MCX does not allow them to be copied without its consent.
- **Every NSE ticker is checked against NSE's own list** (`scripts/check_tickers.py`), once by a person when it is
  added and again with every refresh. Companies rename and demerge (for example, Zomato is now Eternal).
- Brands whose parent company is not listed on NSE or BSE (such as Parle, Amul,
  Flipkart and PhonePe) are left out on purpose. Competitors that are unlisted are
  still named, marked "(unlisted)", so the user knows they cannot buy the stock.

## Disclaimer

Usefolio is for learning only. Company names and numbers are for education.
Past performance does not predict future results. Before investing, do your own
research or talk to a SEBI-registered investment adviser.

## License

MIT. See [LICENSE](LICENSE).
