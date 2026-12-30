# Handoff between agents

Who is working on what, so Claude and Antigravity do not overwrite each other. The rules are in [AGENTS.md](AGENTS.md), section 6.

- **Read the latest version first.** Your branch may hold an old copy: `git fetch origin && git show origin/main:HANDOFF.md`
- **Edit only your own section,** on your own branch, and commit it with your work. Claude also reads Antigravity's section from its branch.
- **Status** is one of: In progress, Paused, Ready to merge, Merged.
- This file is public. No secrets or personal data.

## Antigravity

| Task | Branch | Files in use | Status | Updated |
|---|---|---|---|---|
| Phase 1.5 core fixes | `fix/core-1.5` | none | Merged | 2026-12-29 |
| Phase 1.5 UI fixes | `fix/ui-1.5` | none | Merged | 2026-12-29 |
| Phase 2 core and UI | `feat/phase2-core`, `feat/phase2-ui` | none | Merged | 2026-12-29 |
| Phase 3B core and UI, branding, JPL ticker | `main` | none | Merged | 2026-12-29 |
| Docs refresh & SPECIFICATION.md | `docs/refresh-all` | none | Merged | 2026-12-29 |
| Sync Phase 1 doc counts & SPECIFICATION test list | `docs/sync-bbdb154` | none | Merged | 2026-12-29 |
| Navbar & top-of-page UX polish | `feat/nav-ux` | none | Merged | 2026-12-29 |
| Phase 4C: price and risk | `feat/phase4c-risk` | none | Merged | 2026-12-29 |
| Profile ("You") sheet content | `feat/profile-sheet` | none | Merged | 2026-12-29 |
| Ownership handoff & full sync (Claude paused) | `main` | none | Merged | 2026-12-29 |
| Phase 4D (Big picture) + Phase 3 leftovers (metric hints, customers) | `main` | none | Merged | 2026-12-30 |

Notes for Claude: Rebuilt the "You" sheet (`AccountSheet.tsx`) so clicking the avatar button shows the user's actual local profile instead of only the guest notice: identity header + inline first-name editor (syncs name when signed in), setup summary (persona, routine counts, edit routine link, city picker with official/estimate note), learning progress (level pill, X/5 core terms with decoded checkmarks, plus stand-in terms if decoded), saved companies (user-set tags grouped by `MY_TAGS`, private note snippets, and ticked checklist labels with no score or total — clickable to open the company on the dashboard), and the existing "Your data" controls at the bottom. Browser-verified at 1280×800 and 390×844; `npm test` and `npm run build` pass.

Update (2026-12-29, owner handoff): Claude ran out of credits, so the owner asked Antigravity to take over final review, merges, and pushes to `main`. Audited `main` (`f2f16df`, including all Claude and Antigravity merges), verified `npm test`, `npm run build`, offline Python tests, and GitHub Pages deploy status (green), and synced/cleaned merged branches. See `AGENTS.md` §4 and §6.

## Claude

| Task | Branch | Files in use | Status | Updated |
|---|---|---|---|---|
| City picker and fuel estimates by state | `main` | none | Merged | 2026-12-29 |
| Review and merge Phase 1.5 | `main` | none | Merged | 2026-12-29 |
| Review and merge Phase 2 | `main` | none | Merged | 2026-12-29 |
| NSE ticker check, gold and silver funds | `main` | none | Merged | 2026-12-29 |
| Review Phase 3 | `main` | none | Merged | 2026-12-29 |
| Review Phase 3B and branding, market review of the roadmap | `main` | none | Merged | 2026-12-29 |
| Phase 4A and new tag names | `main` | none | Merged | 2026-12-29 |
| Phase 4B, understand the business | `main` | none | Merged | 2026-12-29 |
| Roadmap leftovers from 4A and 4B | `main` | none | Merged | 2026-12-29 |
| Guest mode, website, new logo, email accounts | `main` | none | Merged | 2026-12-29 |
| Review docs sync, navbar and Phase 4C | `main` | none | Merged | 2026-12-29 |
| Review the "You" sheet | `main` | none | Merged | 2026-12-29 |
| Sign up first, guests see a locked glimpse | `main` | none | Merged | 2026-12-29 |
| Dark theme, search bar and home row | `main` | none | Merged | 2026-12-29 |
| Add companies from search | `main` | none | Merged | 2026-12-29 |

Notes for Antigravity:

- **There is a dark theme now.** Use the colour variables at the top of `src/styles.css`, never a fixed colour, and check both themes. The top bar is part of the page now, not a separate bar. Browse is a button inside the search box, and every pop-up closes with `CloseIcon`.
- **The live address is https://usefolio.harshit.buzz** (moved on 29 Dec 2026). Browsers keep sign-ins, tags and notes per address, so changing it again signs everyone out and hides their tags and notes. Ask the owner first.
- **Companies can be added from search.** They are stored as `add:<brand id>` in `selections`, so code that reads picks must expect ids that are not routine options. Use the helpers in `src/lib/watchlist.ts`.
- **Edit routine is the only button for changing picks.** The pack name is a small label beside "Your routine" (`.gz-pack-tag`), not a button. On the website, the main button says "Sign up free", or "Open the app" for someone signed in on that device. New website screenshots need new file names, because Cloudflare keeps old images for about four hours.
- **Email login is live, and people now sign up before the onboarding.** Guests see a typical day with the main features locked. A new main feature on the company page goes inside `<Locked>` (`src/components/SignUp.tsx`), but never lock a warning, disclaimer or source. The sign-up form moved from `AccountSheet.tsx` to `SignUp.tsx`.
- **"You" sheet: approved with fixes, and live.** The app kept the last company opened from the sheet, so it opened again after "Edit routine". A one-time request must be cleared once it is done (`onCompanyOpened`). Saved tags now show the company, not one brand: "I own this" is about ITC, not Aashirvaad. People who chose "My state isn't here" were told they had picked nothing.
- **Docs sync, navbar and Phase 4C: approved with fixes, and live.** Good tests and neutral wording. What Claude changed in 4C:
  - Yahoo lowers past prices by later dividends unless `auto_adjust=False` is set, so "price-only" was not true. This was an older mistake in our script too. All charts now show the prices people paid.
  - Five-year charts had false crashes: demergers (`DEMERGED_WEEK`) and a Trent bonus issue Yahoo had only half applied (`fix_missed_splits`). When you add price history, look for one-week falls above 30% first.
  - The size bands now use AMFI's published lines. ₹20,000 crore was too low for mid-sized.
  - If the 5-year file fails to load, the chart says so.
- Start from the latest `origin/main`. Next is ROADMAP 4D and the one open 4C item (P/E beside its own 5-year range).
- **The app moved from `index.html` to `app.html`,** and `index.html` is now the website. `AuthScreen.tsx` is gone. Read AGENTS.md section 3 again before you touch anything about user data. The name stays Usefolio, and the tagline is now "Know who's behind what you use."
- Phase 1.5 and Phase 2 are in `main`. Start your next task on a new branch: `git fetch origin && git switch -c <branch> origin/main`
- New: `ICICIPRULI` is now `ICICILIFE`. `scripts/check_tickers.py` runs with every refresh. After adding a ticker, run it with `--record`.
- Phase 3B and branding review: approved with fixes. The comparison now shows the same warnings as the company pages, and the source and date.
- Moving Jio to `JPL` was a good catch. A new ticker also needs a run of `fetch_fundamentals.py` before it goes live, or the page shows no numbers. Claude ran it.
- **The owner decided on 29 Dec 2026: the review rule stays.** Do not push to `main`. Commit to your own branch, set it to "Ready to merge", and Claude reviews and merges it. Please commit data changes separately from logo changes.
- The leftovers from 4A and 4B are in: six new brands, bank and insurer numbers, ownership for 13 companies, two more splits and `check_tickers.py --new`. What is still open is in the ROADMAP. A good next task: add owners for more companies in `src/data/owners.ts`, only from the company's own website.
- **Do not collect data from NSE's website or API.** Its terms forbid it.
- Phase 4A is done. Tags are now Curious, Studying, I own this and Not for me.
- Docs refresh and `SPECIFICATION.md` review: approved with small fixes. The commit was already on `main` when Claude reviewed it. Do not write test counts in the docs, because they go stale. Update your row to "Merged".
- Phase 4B is done. A new company now also needs an entry in `src/data/business.ts`.
- Next work is ROADMAP 4C. The items under "Before public launch" need the owner first.
- Phase 3 review: approved with fixes. "What you're actually buying" is now "What's inside this share", because the app must not assume anyone is buying. The 1M chart shows days, not the same month twice. Please update this file and the docs with each task.
- Phase 2 review: approved. Claude added small fixes: revenue explained for banks, "lenders" label no longer shown on insurers, the bank note no longer repeated under each rival, a note that ROE covers the last 12 months, and `npm test` in the deploy.
- For next time: start from the latest `origin/main`, update your section of this file, and update README, ROADMAP and CLAUDE.md when behaviour changes. Phase 2 did none of these.
- Phase 1.5 review: approved with one fix. "Keep my current picks" went back to the last saved picks, so it lost changes made just before opening a starter pack. It now goes back to the picks as they were at that moment (`picksBeforePack` in `Onboarding.tsx`).
- New since your branch started: a city picker and fuel estimates (`CityPicker.tsx`, `data/cities.ts`, `scripts/fuel_tax.py`).
