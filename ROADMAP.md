# Usefolio Roadmap

## v0.1: Scaffold (current)
- [x] Name and tagline: "Usefolio: Invest in what you use."
- [x] 40 brands across 8 categories, mapped to listed companies
- [x] Step 1 questionnaire and Step 2 company view
- [x] Plain-language glossary: P/E, profit, debt-to-equity, ROE
- [ ] Verify every NSE ticker against NSE
- [ ] Add MIT LICENSE

## v0.2: Explain each company
- [ ] Company page: what it sells, main competitors, who its customers are
- [ ] Side-by-side compare for brands in the same category
- [ ] Save selections in the browser (localStorage)

## v0.3: Real numbers
- [ ] Nightly GitHub Action pulls price and fundamentals data (yfinance for NSE tickers)
- [ ] Commit the data as static JSON for the page to read
- [ ] Show P/E, 3 to 5 year profit trend, debt-to-equity and ROE with peer averages
- [ ] Show "data unavailable" instead of guessing when a value is missing

## v0.4: Guided learning
- [ ] "What is this number?" tooltips on every metric
- [ ] Simple checklist before investing: profit trend, debt, valuation, what could go wrong
- [ ] Source and date shown next to every number

## v1.0: Public launch
- [ ] Legal review of wording with a SEBI-registered adviser
- [ ] Deploy to GitHub Pages with a live link in the README
- [ ] Screenshots and a short demo video for the portfolio
