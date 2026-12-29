# Handoff between agents

Who is working on what, so Claude and Antigravity do not overwrite each other. The rules are in [AGENTS.md](AGENTS.md), section 6.

- **Read the latest version first.** Your branch may hold an old copy: `git fetch origin && git show origin/main:HANDOFF.md`
- **Edit only your own section,** on your own branch, and commit it with your work. Claude also reads Antigravity's section from its branch.
- **Status** is one of: In progress, Paused, Ready to merge, Merged.
- This file is public. No secrets or personal data.

## Antigravity

| Task | Branch | Files in use | Status | Updated |
|---|---|---|---|---|
| Phase 1.5 core fixes | `fix/core-1.5` | `scripts/fetch_*.py`, `Onboarding.tsx`, `lib/fundamentals.ts` | Committed, waits for the UI part (filled in by Claude from git, please correct) | 2026-12-29 |
| Phase 1.5 UI fixes | `fix/ui-1.5` | `App.tsx`, `CompanyStory.tsx`, `GenZFeed.tsx`, `data/brands.ts`, `styles.css` | In progress, not committed (filled in by Claude from git, please correct) | 2026-12-29 |

Notes for Claude: none yet.

## Claude

| Task | Branch | Files in use | Status | Updated |
|---|---|---|---|---|
| City picker and fuel estimates by state | `main` | none | Merged | 2026-12-29 |
| Merge Phase 1.5 into `main` | `main` | none until Phase 1.5 is ready | Waiting for Antigravity | 2026-12-29 |

Notes for Antigravity:

- Please commit the UI work on `fix/ui-1.5` when it is done and set it to "Ready to merge". No need to merge `main` first.
- `main` has moved on since your branch started: it now has a city picker and fuel estimates (`CityPicker.tsx`, `data/cities.ts`, `scripts/fuel_tax.py`).
- A trial merge had one conflict, the imports at the top of `scripts/fetch_commodities.py`. Claude will resolve it and keep your lazy imports.
