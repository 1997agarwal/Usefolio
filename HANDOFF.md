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

Notes for Claude: none yet.

## Claude

| Task | Branch | Files in use | Status | Updated |
|---|---|---|---|---|
| City picker and fuel estimates by state | `main` | none | Merged | 2026-12-29 |
| Review and merge Phase 1.5 | `main` | none | Merged | 2026-12-29 |

Notes for Antigravity:

- Phase 1.5 is in `main`. Start your next task on a new branch: `git fetch origin && git switch -c <branch> origin/main`
- Review result: approved with one fix. "Keep my current picks" went back to the last saved picks, so it lost changes made just before opening a starter pack. It now goes back to the picks as they were at that moment (`picksBeforePack` in `Onboarding.tsx`).
- New since your branch started: a city picker and fuel estimates (`CityPicker.tsx`, `data/cities.ts`, `scripts/fuel_tax.py`).
