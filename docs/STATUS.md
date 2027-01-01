# Status

The MVP is built, following `docs/changes/mvp/plan.md`. `docs/spec.md` describes the product as it stands today.

## Done

- **2026-12-23: Intent clarified.** `docs/changes/mvp/intent.md` records the answers from the intent interview:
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
- **2026-12-23: Plan written.** `docs/changes/mvp/plan.md` lists the files that will change, the work in eight phases (0 to 7), the risks and the tests that prove it.
- **2026-12-23: Plan layout simplified.** The backend is grouped by feature, one module each with its schemas, rules and router, in `backend/` (9 modules instead of about 18). The frontend gets its API types generated from the OpenAPI description, takes `is_late` and `expected_revenue` from the API, and has a `features/activities/` folder. `docs/spec.md` (sections 3.1, 3.3 and 3.4) now matches.
- **2026-12-25: Phase 0, scaffold and commands.** `npm run dev`, `npm run seed`, `npm run gen:api` and `npm test` work on Windows.
- **2026-12-25: Phase 1, backend.** The tables, rules, API, dashboard figures and sample data in `backend/`, with 104 pytest tests.
- **2026-12-25: Phase 2, frontend shell.** The rail, routes, brand tokens, bundled fonts, API client with generated types, and the shared table, form, delete dialog and toast.
- **2026-12-25: Phase 3, organizations, contacts and deals.** Tables, forms, record pages and deletes.
- **2026-12-25: Phase 4, activities.** Timelines, follow-ups, edit, delete and "Mark done".
- **2026-12-25: Phase 5, pipeline.** The board, with mouse and keyboard moves, totals and filters.
- **2026-12-25: Phase 6, dashboard.** It follows `docs/mockups/d-chosen.html`.
- **2026-12-25: Phase 7, full check.** All 207 tests pass: 104 backend, 69 frontend unit and 34 end-to-end. `npm test` also passes from a clean copy, and leaves the app's own database alone. Every section was tried in the real app with a scripted walkthrough, with no errors in the browser's console. Screenshots are in `docs/screens/`.
- **2026-12-25: `npm test` checked and documented.** It runs all three suites, and a failing test in any of them makes its command fail. `AGENTS.md` now says to run it.
- **2026-12-25: Compared with the chosen mockup.** The dashboard and pipeline were checked against `docs/mockups/d-chosen.html` in Playwright at 1600 px, and the differences in icons, sizes, spacing, charts and filter chips were fixed. `docs/screens/mockup-vs-app-dashboard.png` and `mockup-vs-app-pipeline.png` show them side by side. The numbered screenshots are from before this.
- **2026-12-27: Docs reorganized for future changes.** `docs/spec.md` now describes the whole product, checked against the code, and is the authority on it. Each change has its own folder, `docs/changes/<branch name>/`, with its `intent.md` and `plan.md`. The MVP's are in `docs/changes/mvp/`. No code changed.
- **2026-12-28: `npm run check` added.** It runs Prettier, ESLint, tsc, ruff, ty, gitleaks and `npm test`, with a complexity limit of 15 and at least 65% unit test coverage on each side. What it found is fixed in the code, with no rule switched off, and the frontend has 23 more unit tests, for its pages. ESLint stays on 9, because `eslint-plugin-jsx-a11y` doesn't support 10 yet.
- **2026-12-28: Works when the network drops.** Saves and page loads used to wait, with no message, until the computer was back online. They now carry on, because the API is on the same computer, and an end-to-end test covers it.
- **2026-12-28: Hooks added.** A lefthook pre-commit hook formats the staged files, then runs lint, types and gitleaks. Two Claude Code hooks run `npm run check:quick` at the end of a turn, sending a failure back once, and block edits to `.env`. Each was tested in a scratch clone, with real commits and a real Claude Code session.
- **2026-12-28: CI added.** `.github/workflows/ci.yml` scans for secrets, then runs `npm run check`, on every push to any branch. If it fails, the Playwright report is uploaded to the run.
- **2026-12-28: `docs/IMPROVE.md` added.** It sets out how to improve the harness at Deploy, and `AGENTS.md` says when to follow it.
- **2026-12-31: Dark mode.** A toggle at the bottom of the rail switches the app between light and dark, and the choice is remembered. The app opens in light mode until then. The dark colors are tokens in `frontend/src/styles/tokens.css`, and a unit test checks their contrast. Secondary text in light mode is a slightly darker gray. See `docs/changes/dark-mode/`.
- **2027-01-01: Harness improved after dark mode.** The review found updates to docs that the plan promised and the change left out. `AGENTS.md` now says to compare a change with its plan before calling it finished, and `docs/IMPROVE.md` keeps a list of mistakes seen once, so that a second one is noticed.
- **2027-01-01: Subagents added.** `.claude/agents/` has two, both on Sonnet: `reviewer`, which reviews a branch or a commit against `docs/REVIEW.md`, and `ui-check`, which checks the running app in the browser against the brand skill and the spec. A hook, `.claude/hooks/reviewer-read-only.mjs`, lets the reviewer run only commands that read.
- **2027-01-01: Fixes from the subagents' first run.** `docs/spec.md` now has the dark divider and checkbox colors, and says when a follow-up's date leaves out the year. Dark mode has its entry above. `AGENTS.md` says to check a plan against the content of the diff, not just the file list. Hovering over the "Deals won and lost" chart no longer draws the chart library's gray outline.
- **2027-01-01: CI leaves out the end-to-end tests.** `.github/workflows/ci.yml` now runs `npm run check:quick` instead of `npm run check`, and no longer uploads a Playwright report. The end-to-end tests run only locally, with `npm run check` or `npm run test:e2e`.

## Decisions made while building

The spec left these open, or the tools forced them:

- **A main contact can't be moved to another organization** while they're the main contact on deals at the old one. The form says which deals block it. Otherwise a deal would break the rule that its main contact belongs to its organization.
- **"Closing this month"** shows open deals only, since won and lost deals have already closed.
- **"Best month"** in the greeting needs this month to beat every other month. A tie doesn't count.
- **The probability field** is sent to the API only when it was typed in. That's how the backend tells "set by hand" from "not touched" (decision 7).
- **The Late pill** uses the darker Raspberry, because its white text is small (decision 3).
- **The end-to-end tests** use four copies of the app, on ports 8001 to 8004 and 5174 to 5177, so that spec files run side by side. The restart test uses port 8030. The plan had one copy. The CI workflow doesn't run them. If they run on CI again, they use two copies and a longer time limit, because the runner has fewer CPUs.
- **TypeScript stays on 5.9**, because `openapi-typescript` doesn't support 7 yet.
- **Radix's DropdownMenu was left out**, because nothing needed a menu.

## Next

- For a later change: sign-in and several users.

## How to run

You need Node 24 or later, `uv` (https://docs.astral.sh/uv/), Google Chrome (for the tests) and `gitleaks` (https://github.com/gitleaks/gitleaks, for `npm run check`). `uv` fetches Python 3.12 by itself. If you have just installed `uv`, open a new terminal so that it's found.

Install once, from the repo root:

```
npm install
uv sync
```

Then:

- `npm run dev` starts the app. Open http://localhost:5173. The first start creates the database and fills it with sample data. Stop it with Ctrl+C.
- `npm run seed` deletes all the data and loads the sample data again. It works whether the app is running or not.
- `npm test` runs all the tests. They use their own database and ports, so your data and a running app are left alone. `npm run test:unit`, `npm run test:api` and `npm run test:e2e` run one suite each.
- `npm run check` runs every check: formatting, linting, types, secrets and all the tests. `npm run check:quick` leaves out the end-to-end tests, and `npm run format` fixes the formatting.
- `npm run gen:api` writes the frontend's API types again. Run it after changing a schema in the backend.

Your data is in `data/accountable.db`.
