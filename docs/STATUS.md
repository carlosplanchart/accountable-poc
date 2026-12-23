# Status

No code has been written yet.

## Done

- **2026-12-23: Intent clarified.** `docs/intent.md` now records the answers from the intent interview:
  - What deleting does to linked records.
  - Which fields are required, and that tables show about 25 rows to a page.
  - The probability of close for each stage.
  - The deal rules: the main contact is optional and must belong to the deal's organization, what makes a deal late, and what happens to the close date when a deal is won or lost.
  - When follow-ups count as overdue or upcoming.
  - What an activity can relate to.
  - The dashboard's 12-month chart range.
  - How much sample data there is.

- **2026-12-23: Spec written.** `docs/spec.md` sets out the MVP's requirements and design, following the `brand` skill (`.claude/skills/brand/SKILL.md`). It opens with 14 decisions. They started as concerns, and every proposed answer was agreed on the same day.
- **2026-12-23: Tools installed.** `uv` 0.14.0 was installed with winget, and it installed Python 3.12.16.
- **2026-12-23: Mockups made.** `docs/mockups/` has three designs of the dashboard and pipeline, each as an HTML file with a screenshot beside it: A Workspace (`a-workspace`), B Midnight rail (`b-midnight-rail`) and C Ledger (`c-ledger`). They share their sample data in `mockup-data.js`.
- **2026-12-23: Design chosen.** Mockup B's shell and dashboard, with mockup C's pipeline. `docs/mockups/d-chosen.html` combines them, with the feedback applied, and is the reference for the build. `docs/spec.md` records this as decision 15, and its requirements (R-NAV-1, R-PIPE-1, R-PIPE-8, R-DASH-1, R-DASH-3 to R-DASH-5, R-DASH-8) and section 3.5 now match it.

## Next

- Commit the spec, the mockups and this file.
- Build the MVP following `docs/spec.md`, using `docs/TECH_STACK.md` and the `brand` skill.

## How to run

You need Node 24 or later, `uv` (https://docs.astral.sh/uv/) and Google Chrome. `uv` fetches Python 3.12 by itself.

The app hasn't been built yet. Once it is, these commands will work (see `docs/TECH_STACK.md`):

- `npm run dev` starts the app
- `npm test` runs all the tests
- `npm run seed` resets the data to the sample data
