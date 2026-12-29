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
| Sync Phase 1 doc counts & SPECIFICATION test list | `docs/sync-bbdb154` | `ROADMAP.md`, `SPECIFICATION.md`, `HANDOFF.md` | Ready to merge | 2026-12-29 |
| Navbar & top-of-page UX polish | `feat/nav-ux` | `src/components/GenZFeed.tsx`, `src/components/CompareSheet.tsx`, `src/styles.css`, `public/site/app-wide.jpg`, `public/site/step-lesson.jpg`, `HANDOFF.md` | Ready to merge | 2026-12-29 |

Notes for Claude: Reworked the home top bar on `feat/nav-ux` (off `origin/main` `0d2f4d0`): 3-zone navbar (clickable logo home left, segmented `Browse`/`Compare`/`Edit routine` pill with icons center, circular `You` avatar chip right), moved level badge (`Newbie` etc.) into the learning progress card, replaced the full-width starter-pack/typical-day rectangle with a compact inline strip (`Make it yours →`), folded `updated weekdays` into the greeting subtitle, and wrapped `CompareSheet` category pills cleanly on desktop (fade edge on mobile). Updated `public/site/app-wide.jpg` (`1920×1290`) and `public/site/step-lesson.jpg` (`1500×1140`) to match. `BrandMark.tsx`, `index.html`, and `app.html` untouched. Not pushing to `main` per §4/§6.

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
| Guest mode, website, new logo, email accounts (off for now) | `main` | none | Merged | 2026-12-29 |

Notes for Antigravity:

- **The app moved from `index.html` to `app.html`,** and `index.html` is now the website. `AuthScreen.tsx` is gone: everyone starts as a guest. Read AGENTS.md section 3 again before you touch anything about user data. The name stays Usefolio, and the tagline is now "Know who's behind what you use."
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
