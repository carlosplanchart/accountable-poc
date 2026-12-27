# Plan: building the Accountable MVP

> This is the record of the MVP change, which is finished. `docs/spec.md` describes the product as it stands today.

This plan builds what `docs/changes/mvp/intent.md` describes, the way `docs/spec.md` designs it. Requirement IDs (R-…) and decision numbers refer to the spec. The visual reference is `docs/mockups/d-chosen.html` and its screenshot.

## 1. Files that change

Everything here is new except where it says *(changed)*. Nothing in `README.md`, `course/` or `community_contributions/` changes.

### Repo root

| File | What it's for |
|---|---|
| `package.json` | npm workspace (`frontend`), and the scripts `dev`, `test`, `seed`, `gen:api`, plus `test:unit`, `test:api` and `test:e2e` for running one suite at a time. Dev dependencies: `concurrently`, `cross-env` and `@playwright/test`. `engines.node` is `>=24`. |
| `package-lock.json` | npm lockfile |
| `pyproject.toml` | Python project: `requires-python = ">=3.12,<3.13"`, with FastAPI, uvicorn, SQLAlchemy and Pydantic, and pytest and httpx as dev dependencies |
| `uv.lock` | uv lockfile |
| `.python-version` | `3.12`, so that uv picks 3.12 and not the 3.10 on the PATH |
| `playwright.config.ts` | Uses Chrome (`channel: "chrome"`). Its web server seeds `data/test.db` and starts the app on its own ports (backend 8001, frontend 5174), so the tests never touch your data or the app you're running. |
| `.gitignore` *(changed)* | Adds `data/`. `*.db` is already ignored. |
| `docs/STATUS.md` *(changed)* | How to install and run the app, and what's done, after each phase |

### Backend: `backend/`

The backend is grouped by feature. Each record type has one module, which holds its Pydantic schemas, plain functions for its rules and queries, and its router. The routes are thin wrappers around those functions, so the tests can call the rules directly, and the rules stay separate from the HTTP code without a layer of their own. When a module grows too big, it becomes a folder of the same name (for example `deals/`), at that point and not before.

| File | What it's for |
|---|---|
| `backend/__init__.py` | Package marker. `backend` is the package, so imports read `backend.deals`, and the commands are `uvicorn backend.main:app` and `python -m backend.seed`. |
| `backend/db.py` | The database path from `ACCOUNTABLE_DB`, with the default `data/accountable.db`; the SQLAlchemy Core engine (`PRAGMA foreign_keys = ON`); the four tables of spec 3.2 with their indexes and check constraint; and `create_all`. There is no CORS setup, because Vite forwards `/api` to the backend, so the browser only ever talks to one origin. |
| `backend/rules.py` | The rules several features share: the stage list, the usual probabilities and the open and closed sets; working out "today" from the `?today=` parameter (decision 10); and the late, overdue and upcoming rules. The backend's one source of truth for them. |
| `backend/organizations.py` | Create, read, update and delete; the record page with its contacts, deals and summary figures (R-ORG-2); and the delete rule and delete-impact counts (R-DEL-1 to R-DEL-3) |
| `backend/contacts.py` | The same for contacts, including the delete rule of decision 5 and the timeline with the main contact's deal activities (R-ACT-4) |
| `backend/deals.py` | The same for deals, plus `is_late` and `expected_revenue` on every deal (R-DEAL-5, R-DEAL-6), the probability rule (R-DEAL-3, decision 7), the main-contact check (R-FRM-5), stage-change entries (R-DEAL-7), and the pipeline: the board, and `move(deal, stage, index)`, which puts the card at its new place, renumbers the columns and applies the stage rules in one transaction (R-PIPE-2, R-PIPE-3) |
| `backend/activities.py` | The same for activities, with mark done, and `stage_change` entries refused for create, edit and delete (decision 6) |
| `backend/dashboard.py` | The key figures, 12 months by month, the funnel, the pipeline by stage, follow-ups, recent activity and the greeting sentence (R-DASH-1 to R-DASH-8) |
| `backend/main.py` | The FastAPI app. It mounts each module's router under `/api`, and creates and seeds the database at startup if it's new (R-RUN-2). |
| `backend/seed.py` | The sample data, run as `python -m backend.seed` (R-SEED-1 to R-SEED-3). It uses a fixed random seed, builds dates relative to today, and empties the tables rather than deleting the file. |
| `backend/tests/conftest.py` | A fresh temporary database for each test, a FastAPI `TestClient`, a fixed "today", and small factories for records |
| `backend/tests/test_*.py` | See [Proof](#4-proof) |

### Frontend: `frontend/`

| File | What it's for |
|---|---|
| `frontend/package.json` | React, React DOM, React Router, TanStack Query, TanStack Table, React Hook Form, Zod, `@hookform/resolvers`, Recharts, `@dnd-kit/core`, `@dnd-kit/sortable`, Radix UI (Dialog, AlertDialog, DropdownMenu and Toast), lucide-react, date-fns and the three `@fontsource` font packages. Dev dependencies: Vite, TypeScript, Vitest, Testing Library, jsdom and `openapi-typescript`. Its `gen:api` script writes `src/api/schema.ts`. |
| `frontend/vite.config.ts` | Proxies `/api` to the backend's port, taken from an environment variable so the end-to-end tests can use port 8001. It also holds the Vitest settings. |
| `frontend/tsconfig.json`, `frontend/index.html`, `frontend/src/main.tsx` | Basic setup |
| `frontend/src/App.tsx`, `frontend/src/routes.tsx` | The rail and page frame, and the routes for `/`, `/organizations(/:id)`, `/contacts(/:id)`, `/deals(/:id)` and `/pipeline` (R-NAV-1 to R-NAV-3) |
| `frontend/src/styles/tokens.css`, `global.css` | The colors, stage colors, shadows and corner rounding of spec 3.5, and the fonts from `@fontsource` (decision 2) |
| `frontend/src/api/client.ts` | A typed `fetch` wrapper that adds `?today=` and turns 422 errors into field errors for the forms |
| `frontend/src/api/schema.ts` | Types generated from the backend's OpenAPI description by `npm run gen:api`, never edited by hand, so they can't drift from the backend's schemas. The file is committed, and is generated again whenever a schema changes. |
| `frontend/src/api/organizations.ts`, `contacts.ts`, `deals.ts`, `activities.ts`, `dashboard.ts` | TanStack Query hooks. They stay in one shared folder because several features use them: the pipeline, the dashboard and the record pages all use deals. |
| `frontend/src/lib/money.ts`, `dates.ts`, `stages.ts` | Formatting `$48,500` and `$1.2M`; dates and relative dates; and the stage order with its colors, heading fills and usual probabilities. The business rules are not repeated here: `is_late` and `expected_revenue` come from the API with each deal. The stage probabilities are kept only so the board can update a moved card before the server answers. |
| `frontend/src/components/Rail.tsx` | The navigation rail |
| `frontend/src/components/DataTable.tsx` | Search, sorting and 25 rows to a page, with the "26–50 of 61" line, Edit and Delete on each row, and the empty-state message (R-TBL-1 to R-TBL-6) |
| `frontend/src/components/FormDialog.tsx`, `ConfirmDelete.tsx` | The modal form frame (R-FRM-1), and the delete dialog that loads its counts from the delete-impact endpoint (R-DEL-1, R-DEL-2) |
| `frontend/src/components/StageBadge.tsx`, `LateBadge.tsx`, `EmptyState.tsx`, `Toast.tsx` | Shared pieces. Money is shown by calling `lib/money.ts` directly. |
| `frontend/src/features/activities/` | `Timeline.tsx` and `ActivityForm.tsx`, used on the contact and deal pages |
| `frontend/src/features/organizations/` | `OrganizationsPage.tsx`, `OrganizationPage.tsx` and `OrganizationForm.tsx` |
| `frontend/src/features/contacts/` | `ContactsPage.tsx` (with the status chips), `ContactPage.tsx` and `ContactForm.tsx` |
| `frontend/src/features/deals/` | `DealsPage.tsx`, `DealPage.tsx` and `DealForm.tsx` (the contact list narrows to the chosen organization) |
| `frontend/src/features/pipeline/` | `PipelinePage.tsx`, `Board.tsx`, `StageHeader.tsx` (the chevron headings), `DealCard.tsx`, `PipelineFilters.tsx` and `useBoard.ts` (the board's state, moving cards and working out the column totals before the server answers, and putting them back if it fails) |
| `frontend/src/features/dashboard/` | `DashboardPage.tsx`, `Greeting.tsx`, `KeyFigures.tsx`, `RevenueChart.tsx` (line), `WonLostChart.tsx` (bar), `Funnel.tsx`, `PipelineByStage.tsx`, `FollowUps.tsx` and `RecentActivity.tsx` |
| `frontend/src/**/*.test.ts(x)`, `frontend/src/test/setup.ts` | See [Proof](#4-proof) |

### End-to-end tests: `e2e/`

| File | What it's for |
|---|---|
| `e2e/fixtures.ts` | Reseeds the test database before each spec file, fails any test that logs a console error, and has helpers for dragging a card and opening a record |
| `e2e/*.spec.ts` | See [Proof](#4-proof) |

## 2. Order of work

Each phase ends with something that works and with its tests passing. Phases run in order, and `docs/STATUS.md` is updated at the end of each one.

### Phase 0: Scaffold and commands

1. Root `package.json` with the workspace, `pyproject.toml`, `.python-version`, then `uv sync` and `npm install`.
2. A minimal FastAPI app (`backend/main.py`) with `GET /api/health`, and a Vite and React page that calls it through the proxy.
3. Wire up `npm run dev` (`concurrently` with `cross-env`), `npm run seed` (a stub for now), `npm run gen:api` and `npm test`, which runs Vitest, then pytest, then Playwright. Each runner has one placeholder test.
4. Add `data/` to `.gitignore`. Write the install and run steps in `STATUS.md`.

**Done when** `npm run dev` serves the page on Windows, the health call works, and `npm test` passes with the three placeholder tests.

### Phase 1: Backend data, rules and API

1. `db.py` with the tables, and `rules.py`.
2. The feature modules `organizations.py`, `contacts.py`, `deals.py` and `activities.py`, each with its schemas, functions and router:
   - create, read, update and delete for each kind of record
   - the field rules and the main-contact check
   - delete rules and delete-impact counts (decision 5)
   - the probability rule (decision 7)
   - stage-change entries, which can't be edited (decision 6)
   - timelines, including the main contact's deal activities
   - `is_late` and `expected_revenue` on every deal
3. The board and `move` in `deals.py`, with positions and renumbering.
4. `dashboard.py`: the figures and the greeting sentence.
5. Every endpoint in spec 3.3 mounted in `main.py`, with `?today=`.
6. `seed.py` with the data of R-SEED-1. Seed at startup when the database is new. `npm run seed` empties the tables and loads the data again.
7. Pytest for all of the above.

**Done when** every backend test in Proof passes, `npm run seed` works whether the app is running or not, the API's `/docs` page lists every endpoint, and `npm run gen:api` writes the frontend's types from it.

### Phase 2: Frontend shell and shared pieces

1. `tokens.css` and the fonts from `@fontsource`. No request to Google at runtime.
2. The rail and routing, with a placeholder for each page.
3. The API client with the generated types, the query hooks, and `lib/` (money, dates, stages).
4. `DataTable`, `FormDialog`, `ConfirmDelete`, `StageBadge`, `LateBadge`, `EmptyState` and `Toast`.
5. Vitest for `lib/` and the shared components.

**Done when** each section opens from the rail, the fonts load with the network off, and the frontend unit tests pass.

### Phase 3: Organizations, contacts and deals

1. Organizations: table, form, record page with its contacts and deals and summary figures, and delete with counts.
2. Contacts: table with status chips and counts, form, record page with organization and deals, and delete.
3. Deals: table with late badges, a form whose contact list narrows to the organization, a record page, and delete.
4. "Add contact" and "Add deal" from an organization's page, with the organization already chosen.

**Done when** every table can search, sort, page, add, edit and delete, and changes survive a refresh and a restart.

### Phase 4: Activities, timelines and follow-ups

1. `features/activities/`: `ActivityForm` (note, call or email, the contact or deal, a description, when it happened, and a follow-up) and `Timeline`. Stage changes can't be edited.
2. A timeline and "Log activity" on contact and deal pages. A contact's timeline includes their deals' activities.
3. "Mark done", edit and delete for activities.

**Done when** logging, editing and deleting activities works on both kinds of page, and changing a deal's stage in its form adds a stage-change entry.

### Phase 5: Pipeline

1. `Board` with dnd-kit, with one sortable container for each stage, a 4 px Cerulean line where the card will land, and a tilt and lifted shadow while dragging.
2. `useBoard`: on drop, it moves the card and works out the totals at once, sends `PATCH /move`, and puts the card back with a message if the server says no (R-PIPE-4, R-PIPE-5).
3. Chevron headings with count, value and expected revenue. The header totals for open deals.
4. Cards as in R-PIPE-1, with late tint and pill, and quieter Won and Lost cards.
5. "Add deal" in each column, with that stage chosen. Clicking a card opens the deal. Keyboard moves work.
6. Filter chips: All deals, Late only and Closing this month. The totals stay the same while a filter is on (R-PIPE-8).

**Done when** cards move between columns and within one, land where they were dropped, stay there after a refresh, and the totals change as they drop.

### Phase 6: Dashboard

1. The greeting (R-DASH-8) and the hero panel with the key figures beside the revenue line chart.
2. The funnel (a Recharts `FunnelChart` or SVG bands), the deals won and lost bar chart, and open pipeline by stage.
3. Follow-up cards with Done checkboxes, and recent activity with links.
4. Fetch the dashboard again whenever it is opened (R-DASH-7).
5. Compare it side by side with `d-chosen.png`.

**Done when** the dashboard matches the mockup, its figures match the data, and a deal marked won or a new follow-up shows up there.

### Phase 7: End-to-end proof and sign-off

1. Write the Playwright specs listed in Proof.
2. `npm test` from a clean checkout, on Windows: everything passes, and your own `data/accountable.db` is unchanged.
3. The check by hand that success criterion 8 asks for (decision 14), using Playwright MCP or a person: every section and every action, each screen checked by eye against the mockup and the brand, and the console watched. Screenshots go in `docs/screens/`.
4. Update `STATUS.md`: how to run the app, what's done, and anything left over.

**Done when** all eight success criteria in the intent are met.

## 3. Risks

| Risk | Effect | How we handle it |
|---|---|---|
| **Dragging between and within columns with dnd-kit.** Several containers, dropping at the very top or bottom, empty columns and moving cards before the server answers are the hardest part. | Cards jump, land in the wrong place, or the totals lag. | Use dnd-kit's documented multiple-containers sortable pattern, not custom code. Keep the board's state in one reducer in `useBoard`, with unit tests. The server returns the new order of the column, and that's what counts. Test it end to end with a refresh. |
| **Playwright dragging with dnd-kit.** dnd-kit's pointer sensor needs real pointer movement, so `dragTo` alone can fail. | Flaky end-to-end tests. | A helper in `fixtures.ts` that uses `mouse.down`, `mouse.move` in steps and `mouse.up`, with an activation distance set to suit. A keyboard-drag test as well. |
| **Dates and "today".** The sample data, late, overdue and upcoming, and the greeting all depend on the date and time. | Tests that pass today and fail tomorrow, or around midnight. | The seed builds dates relative to today. The backend takes `?today=`. Pytest fixes today. Playwright sets the browser clock with `page.clock` so the greeting and the dates are stable. Dates are calendar dates with no time zone (decision 10). |
| **Windows.** File locks on SQLite, shell differences in npm scripts, and `uv` not being on the PATH in shells that were open before it was installed. | `npm run seed` fails while the app runs, or the commands fail on Windows only. | The seed empties the tables inside a transaction and never deletes the file. Scripts use `concurrently` and `cross-env`, with no shell-specific syntax. STATUS.md says to restart the terminal after installing uv. The commands are proven on Windows in phase 0. |
| **Ports already in use**, for example when the app is running while you run the tests. | The end-to-end run fails, or tests run against your data. | The tests use their own ports (8001 and 5174) and their own database file. `reuseExistingServer` is off. |
| **Working with no internet.** Fonts from Google, or any library that loads from a CDN. | The app looks wrong offline (R-RUN-5). | The fonts come from `@fontsource`. An end-to-end test blocks every request that doesn't go to localhost, and checks the page still renders with its fonts. |
| **The funnel shape and the chevron headings.** Recharts' funnel may not match the mockup's bands exactly, and the chevrons use `clip-path`. | Small differences from the mockup. | Use Recharts `FunnelChart` with a custom shape. If it can't match, draw the bands as SVG, which is a small component. Compare with `d-chosen.png` in phase 6. |
| **Contrast.** White text on brand colors is often too faint. | Hard-to-read headings and badges. | Use only the pairs in the spec 3.5 stage colors table, which have their ratios, and the darker text shades. Check by eye in phase 7. |
| **Scope creep.** R-PIPE-8's filters and the greeting are small additions to the intent, and it's tempting to add more. | A late MVP. | Build only what the spec lists. Anything new goes in STATUS.md as a later idea. |
| **Money in JSON.** Floating-point errors in sums. | Totals that are off by a cent. | Store `numeric(12,2)`. Do the sums in the backend with `Decimal` and send them rounded to cents. The frontend's own totals are for display while a card is moving, and are replaced by the server's when it answers. |
| **Delete rules that differ from the intent's wording** (decision 5). | A surprise when someone deletes a contact. | The confirmation dialog states the effect with counts. A pytest test covers the case where an activity has both a contact and a deal. |

## 4. Proof

`npm test` runs the three suites below, and fails if any test fails. Each test is listed with the requirement it proves.

### Backend unit tests (pytest, `backend/tests/`)

**`test_organizations.py`**
- Create, read, update and delete; a name is required (R-FRM-2).
- A single organization comes with its contacts, its deals and its summary figures (R-ORG-2).
- Delete-impact counts its contacts, deals and their activities. Deleting removes them all in one transaction (R-DEL-1 to R-DEL-3).

**`test_contacts.py`**
- A name and an organization are required. An email has to look like one, and a blank email is allowed (R-FRM-3).
- The status filter works (R-TBL-7).
- Delete-impact counts the activities and the deals that will lose their main contact. After the delete, those deals remain with no main contact (R-DEL-1).
- An activity linked to both the contact and a deal is kept on the deal, and its contact is cleared (decision 5).
- The timeline holds the contact's own activities, plus the activities on deals where they're the main contact, newest first (R-ACT-4).

**`test_deals.py`**
- A name, an organization, a stage and a value are required. The value is 0 or more, and the probability is 0 to 100 (R-FRM-4).
- A main contact from another organization is refused with a 422 error (R-FRM-5).
- A stage change sets the usual probability. A probability set by hand is kept until the stage changes. Changing both in one save keeps the typed probability (R-DEAL-3, decision 7).
- Moving to Won or Lost keeps the close date (R-DEAL-4).
- `is_late` is right for: an open deal with a past date, today, a future date, Won or Lost with a past date, and no close date (R-DEAL-5).
- `expected_revenue` is the value times the probability, rounded to cents (R-DEAL-6).
- Each stage change writes one stage-change entry with the right wording. Creating a deal writes none (R-DEAL-7).
- Delete-impact counts the deal's activities, stage changes included. Deleting removes them.

**`test_pipeline.py`** (the board and `move` in `deals.py`)
- Moving within a column to the top, the middle and the bottom gives positions with no gaps.
- Moving to another column at an index, and into an empty column, renumbers both columns.
- A move to another stage sets the probability and writes the stage change. A move within a column does neither.
- An index out of range goes to the end. An unknown deal returns 404.
- The order is still there when it's read back (R-PIPE-2, R-PIPE-3).

**`test_activities.py`**
- At least one of a contact or a deal is required, and so are a description and when it happened.
- Edit, delete and mark done work.
- Creating, editing or deleting a `stage_change` through the API returns a 400 error (decision 6).

**`test_dashboard.py`** (uses a small fixture whose answers are known)
- Revenue won this month and the change from last month.
- The open pipeline, its count and the expected revenue.
- The win rate over 12 months.
- Twelve months of won counts, won revenue and lost counts, by close date, including months with nothing (R-DASH-1 to R-DASH-3).
- Funnel values at each stage or later, plus won (R-DASH-4).
- Follow-ups: overdue before today; upcoming from today to 14 days ahead; nothing at 15 days; nothing done (R-ACT-5, R-DASH-5).
- Recent activity: the 10 newest, stage changes included (R-DASH-6).
- The greeting's sentence follows its order of rules (R-DASH-8).
- A deal marked won, or a new follow-up, changes the figures (R-DASH-7).

**`test_seed.py`**
- The counts and mix of R-SEED-1: 12 organizations, 30 contacts across every status, 30 deals across every stage with at least 3 late, and 60 activities with overdue and upcoming follow-ups.
- The rules of R-SEED-3: main contacts belong to the deal's organization, probabilities match their stages except for the deals set by hand, positions are right, and each deal's stage changes are in a believable order.
- Running the seed twice gives the same data.
- The seed works while another connection has the database open.

### Frontend unit tests (Vitest and Testing Library, `frontend/src/`)

| File | What it tests |
|---|---|
| `lib/money.test.ts` | `$48,500`, `$1.2M`, `$0`, and cents rounded |
| `lib/dates.test.ts` | `12 Jan 2027`, "3 days ago", and today, overdue and upcoming at their edges |
| `lib/stages.test.ts` | Six stages in order, the probabilities, and the heading fill and text pairs |
| `features/pipeline/useBoard.test.ts` | Moving a card before the server answers, between and within columns; the totals for a column and the board updating at once, with only open deals counted on the board; putting the card back if the server fails; and the filters hiding cards without changing the totals (R-PIPE-4, R-PIPE-5, R-PIPE-8) |
| `components/DataTable.test.tsx` | Search across the listed columns, sorting both ways, 25 rows to a page with the "26–50 of 61" line, going back to page 1 on a new search, and the empty-state message (R-TBL-1 to R-TBL-6) |
| `components/ConfirmDelete.test.tsx` | The wording for each kind of record, with counts from a mock answer (R-DEL-1) |
| `features/deals/DealForm.test.tsx` | Required fields, the contact list narrowing to the organization, a mismatched contact being cleared when the organization changes, and the probability following the stage unless typed in (R-FRM-2, R-FRM-5, R-DEAL-3) |
| `features/contacts/ContactForm.test.tsx` | The email check, and the status defaulting to Lead (R-FRM-3, R-FRM-7) |
| `features/activities/ActivityForm.test.tsx` | A contact or deal is required, and the follow-up date is optional |
| `features/dashboard/Greeting.test.tsx` | Morning, afternoon or evening, and the sentence the backend chose |

### End-to-end tests (Playwright with the installed Chrome, `e2e/`)

Every spec starts from freshly seeded test data, with a fixed browser clock, and fails if any console error appears.

| File | What it proves | Success criteria |
|---|---|---|
| `start.spec.ts` | `/` opens the dashboard with sample data. Every section shows records. Fonts load with requests outside localhost blocked. | 1, R-RUN-5 |
| `organizations.spec.ts` | Add, search, sort, page, edit and delete an organization. The delete dialog's counts match, and its contacts and deals are gone afterwards. Changes survive a reload. The record page shows its contacts and deals. | 2, 3 |
| `contacts.spec.ts` | Add a lead, a qualified contact and a customer. Filter by status. Edit, and enter a bad email to see the message. Delete a contact who is a deal's main contact: the deal remains with no contact. The record page shows the organization and the timeline. | 2, 3 |
| `deals.spec.ts` | Add a deal: only the organization's contacts can be picked. Edit its stage and see the probability change. Late deals show their badge in the table. Delete a deal, and its activities are gone. | 2, 3, 4 |
| `persistence.spec.ts` | Make changes, restart the backend, and they're all still there. Run `npm run seed`, and the sample data comes back. | 2 |
| `pipeline.spec.ts` | Drag a card to another column: the stage and probability change, the column and board totals change at once, and the deals table shows both. Drag within a column, to the top and the bottom, and reload: it stays put. Add a deal from a column, and it appears at that stage. Late cards show their pill. The filters work. A keyboard move works. | 4 |
| `activities.spec.ts` | Log a note with a follow-up on a contact, and a call on a deal. Both appear newest first, and the deal's call also appears on its main contact's timeline. A stage move adds "Moved from X to Y". Edit and delete an activity. | 5 |
| `dashboard.spec.ts` | The figures match the seeded data. Mark a deal won, and revenue won and the win rate change. Add a follow-up due tomorrow, and it appears under upcoming. Mark it done, and it disappears. Overdue items are marked. The line chart, the bar chart and the funnel are visible. | 6, 7 |

### The check by hand (success criterion 8)

After `npm test` passes, someone uses the app end to end in Chrome, the way a salesperson would. They go through every section and every action above, check each screen by eye against `docs/mockups/d-chosen.png` and the brand, and watch the console for errors. Screenshots go in `docs/screens/`, and the outcome goes in `docs/STATUS.md`. Passing tests alone does not complete the MVP.
