# CONTRIBUTING.md — Contributing to Usefolio

Thanks for helping make investing easier to understand for beginners.

---

## Ground rules

1. **Education, not advice.** Contributions must not tell a user to buy, sell or hold any share. Read [AGENTS.md](AGENTS.md) section 1 before you start.
2. **Plain language.** If a beginner would need a term explained, explain it in the same sentence.
3. **Honest numbers.** Show "n/a" when data is missing. Never fill a gap with a guess.
4. **Original work.** Do not copy another app's branding, logos or text.

---

## Adding a product or company

All products live in [`src/data/brands.ts`](src/data/brands.ts). Each entry is a `Brand`:

```typescript
{
  id: "colgate",                       // unique, lowercase, hyphenated
  brand: "Colgate",                    // the product name people see
  company: "Colgate-Palmolive (India)",// the listed parent company
  ticker: "COLPAL",                    // NSE symbol, checked on nseindia.com
  category: "personal-care",           // one of the CategoryId values
  whatYouUse: "Toothpaste",            // plain-language description
  competitors: ["Pepsodent (HUL)", "Dabur Red"]
}
```

To make a product appear during onboarding, add an option to a step in [`src/data/routines.ts`](src/data/routines.ts) with the brand's `id` in `brandIds`. Also add an entry explaining how the company makes money and what its costs depend on in [`src/data/business.ts`](src/data/business.ts) (enforced by `npm test`).

Before you open a pull request:

1. **Check the ticker on NSE.** Companies rename and demerge. Then run `python scripts/check_tickers.py --record`, read the name NSE gives for your ticker, and commit `scripts/nse_checked.json`.
2. **Run the data script** and confirm the new ticker returns data: `python scripts/fetch_fundamentals.py`. Commit the regenerated `public/data/fundamentals.json` only if you ran the script yourself.
3. **Do not list an unlisted parent.** Brands whose parent is not listed on NSE or BSE are left out on purpose. Mention them in `competitors` as "(unlisted)" instead.
4. **Competitors** are free text. Write the name as customers would recognise it, with the parent in brackets if it helps, e.g. `"Pepsodent (HUL)"`. If the parent is listed on NSE, also add the exact same text to [`src/data/competitors.ts`](src/data/competitors.ts) with its ticker.
5. **Say how the company makes money** in [`src/data/business.ts`](src/data/business.ts): one line on what it earns from, one on what its costs depend on. No judging words and no numbers. `npm test` fails without it.
6. **If the share listed less than two years ago,** add `listedOn` in [`src/data/companyNotes.ts`](src/data/companyNotes.ts), so the page warns that it has little history.

---

## Code changes

- Run `npm test` and `npm run build` and make sure both pass.
- For script or data changes, run `python -m unittest discover -s scripts` inside the Python venv (`pip install -r scripts/requirements.txt`).
- Check the change in a browser: start as a guest, pick a few routine steps, check a company story and an expanded competitor, at a wide and a phone width.
- Keep the style consistent: plain CSS in `src/styles.css`, no new dependencies without a clear reason.
- Read [SPECIFICATION.md](SPECIFICATION.md) for data contracts and [HANDOFF.md](HANDOFF.md) before starting work.
- Do not commit secrets, `.env` files or `node_modules`.

## Pull requests

- One topic per PR.
- Describe what changed, why, and how you checked it.
- For data changes, include the source you used to check the ticker or the company name.

## Reporting data problems

If a number looks wrong, open an issue with the ticker, the field, the value shown, and where you checked the correct value (NSE or the company's filings). Do not paste personal data into an issue.
