# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built and tested. It uses the stack in `docs/TECH_STACK.md` and the brand in the `brand` skill (`.claude/skills/brand/SKILL.md`). Where this spec makes a decision that the intent leaves open, it says so, and the decisions below record the ones that were agreed.

## Decisions

These started as concerns. Each proposed answer was agreed on 2026-12-23, and the rest of this spec follows them.

1. **The parts of the stack on this machine.** Node v26.14.0 was already installed. *Done:* `uv` 0.14.0 was installed with winget, and it installed Python 3.12.16. The Python on the PATH is still 3.10, but `uv` uses 3.12. `docs/STATUS.md` will carry a short setup note: install Node 24 or later, `uv` and Google Chrome. Chrome is needed for the Playwright tests.
2. **Fonts from Google Fonts versus working offline.** The brand fonts come from Google Fonts, but the app must work with no internet connection. *Agreed:* bundle the fonts with the app using the `@fontsource` npm packages, and never load them from fonts.googleapis.com at runtime.
3. **Some brand colors fail contrast for text.** With white text, Cerulean `#118AB2` gives 3.96:1 and Raspberry `#EF476F` gives 3.62:1. Both are below the 4.5:1 that small text needs. As text on white, Sea Green gives 1.89:1, Marigold 1.62:1 and Coral 2.35:1. *Agreed:* use the brand colors as they are for fills, chart marks and large type, and use the darker text shades in [Color tokens](#color-tokens), which reach at least 4.7:1. Use Midnight text on Sea Green, Marigold and Coral, as the brand says. Badges with white text on Cerulean or Raspberry use bold text of 14 px or larger, or the darker shade.
4. **There are six stages but five brand colors, and Raspberry is also the alert color.** If Raspberry colored a stage, a late deal would look the same as a deal at that stage. *Agreed:*
   - The four open stages use Cerulean (New), Marigold (Qualified), Coral (Proposal) and a deeper Sea Green (Negotiation).
   - Won uses Sea Green.
   - Lost uses a neutral slate, `#5B7680`.
   - Raspberry is kept only for late and overdue.

   This bends the brand's rule about which color comes first.
5. **Activities linked to both a contact and a deal.** The intent says deleting a contact deletes "their activities", but an activity can belong to a contact and a deal at once. *Agreed:* an activity logged from a deal page stores only the deal. It shows on the main contact's timeline because the timeline query includes it, not because it is copied. Deleting a contact deletes the activities whose contact is that contact. If such an activity also has a deal, it is kept on the deal and its contact is cleared, so a deal never loses its history. This changes the intent's wording slightly.
6. **Stage-change entries are activities, but they can't be edited.** The intent counts them among a deal's activities, and lists the activity types as note, call and email only. *Agreed:* store them in the activities table with the type `stage_change`. They show in timelines and in recent activity, and can't be edited, deleted on their own or given a follow-up. They are deleted with their deal.
7. **Editing the stage and the probability in the same save.** *Agreed:* if one save changes both the stage and the probability, the probability that was typed in is kept. If the stage changes and the probability was not touched, the deal takes the new stage's usual probability.
8. **Won and Lost on the board.** "One column per stage" means six columns, and over time Won and Lost will fill up. *Agreed:* show all six columns. The board's totals count open deals only. The Won and Lost columns show their own count and value, so they are not mistaken for pipeline.
9. **Sample data has to be dated relative to today.** If the dates were fixed, the late deals, overdue follow-ups and the 12-month charts would go stale. *Agreed:* the seed builds every date as an offset from the day it runs. A fixed random seed makes the names and amounts the same on every reset.
10. **What "today" means.** *Agreed:* all dates are calendar dates with no time zone, and "today" is the local date of the computer, worked out in the browser. Activity times (`occurred_at`) are stored as local date-times.
11. **How money is shown.** The brand says money is always shown with its currency, and there is only one currency. *Agreed:* show amounts as `$48,500`. Large figures on the dashboard use short forms such as `$1.2M`, with the full amount in a tooltip. Form fields are labeled "Value (USD)".
12. **Sorting, searching and paging run in the browser.** At about 30 rows per table, loading each list whole and using TanStack Table to sort, filter and page is simpler and faster than doing it on the server. If the data grows past a few thousand rows, this moves to the API. That is noted here, but it isn't in scope.
13. **Stale references in the docs.** `docs/STATUS.md` points to `docs/BRAND.md`, which has been deleted now that the brand lives in a skill. *Done:* STATUS.md now points to the skill, and the move was committed in `e651e43`.
14. **Success criterion 8 needs a check by hand.** Playwright tests are necessary, but the intent also asks for a real end-to-end session in a browser, with every screen checked by eye and the console watched. *Agreed:* treat that as a separate step before sign-off, done by hand or with Playwright MCP, and record it in STATUS.md.
15. **The design direction.** Three mockups were made in `docs/mockups/`. *Agreed:* the app uses **mockup B (Midnight rail)** for its shell and dashboard, and **mockup C (Ledger)** for the pipeline. `docs/mockups/d-chosen.html` puts the two together, with the feedback below applied, and is the reference for the build. Section 3.5 describes it. The feedback:
    - B's dark rail is a dark surface in an otherwise light app. It is kept on purpose, as the frame around the light pages.
    - The MVP has no user accounts, so there's no name in the greeting and no avatar in the rail.
    - B's "Quarter / 12 months" switch is left out, because the dashboard always covers 12 months.
    - The rail spells out every section's name, including "Organizations", instead of B's "Home" and "Orgs".
    - The pipeline sits inside B's rail, not under C's top navigation bar.
    - C's column headings are filled with each stage's color. On a filled heading, Negotiation uses the darker green `#047A5B` with white text, because Midnight on `#05A57C` gives only 3.84:1. New uses `#0D6E8F` and Lost uses slate, both with white text.
    - C's "exp." is written out as "expected", because the brand asks for plain labels.
    - Late cards on the pipeline use a tint and a "Late" pill, not an outline.

---

## 1. Scope

The MVP is a single-user sales CRM that runs on the user's own computer, with five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. These are left out, as the intent says: sign-in, several users, dark mode, phone layout, AI, integrations, other currencies, extra reports, tags or custom fields, editable stages, and import or export.

Target screen: a laptop or desktop of 1280 px wide or more, in light mode. The layout should still be usable at 1024 px.

## 2. Requirements

Each requirement has an ID so that tests and reviews can refer to it.

### 2.1 Running the app

- **R-RUN-1** `npm run dev` starts the backend and the frontend together on Mac, Linux and Windows, and prints the address to open. The address is `http://localhost:5173`, and the API runs on `http://localhost:8000`.
- **R-RUN-2** The first time the app starts, if there is no database file, the backend creates one and fills it with the sample data.
- **R-RUN-3** `npm run seed` deletes all the data and loads the sample data again. It works whether the app is running or not.
- **R-RUN-4** `npm test` runs the frontend unit tests, the backend unit tests and the end-to-end tests, and fails if any of them fails. The tests use their own database file.
- **R-RUN-5** Nothing at runtime needs the internet: no font, script or image is loaded from a CDN.
- **R-RUN-6** Every change is saved to SQLite as soon as it's made, and is still there after a browser refresh and after the app restarts.

### 2.2 Navigation and layout

- **R-NAV-1** A dark navigation rail on the left lists the five sections, each with an icon and its name, with Dashboard first. Opening `/` lands on the Dashboard.
- **R-NAV-2** Every record has its own address (`/organizations/:id`, `/contacts/:id` and `/deals/:id`), so the browser's back button and refresh both work.
- **R-NAV-3** Every record page has a link back to its list, and links to the records it's linked to.

### 2.3 Tables (Organizations, Contacts, Deals)

- **R-TBL-1** Each table has a search box. As you type, it filters rows by the text columns, ignoring case:
  - Organizations: name, industry and website
  - Contacts: name, email, job title and organization
  - Deals: name, organization and main contact
- **R-TBL-2** Clicking a column heading sorts by that column. A second click reverses the order. The heading shows an arrow for the current order.
- **R-TBL-3** Rows come 25 to a page, with previous and next buttons and a line such as "26–50 of 61". Searching or filtering goes back to page 1.
- **R-TBL-4** An "Add" button above each table opens the form for a new record.
- **R-TBL-5** Each row has Edit and Delete actions. Clicking anywhere else on the row opens the record's page.
- **R-TBL-6** An empty result shows a short message, such as "No contacts match "acme"", rather than an empty table.

The columns of each table:

| Table | Columns (sortable) |
|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open value |
| Contacts | Name, Organization, Job title, Email, Phone, Status |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date |

- **R-TBL-7** The Contacts table has status filter chips: All, Lead, Qualified and Customer. Each chip shows its count.
- **R-TBL-8** In the Deals table, a late deal shows a Raspberry "Late" badge next to its close date, and its close date is shown in the Raspberry text shade.

### 2.4 Forms and validation

- **R-FRM-1** Adding and editing happen in a modal dialog. The form has Save and Cancel buttons. Escape and Cancel close it without saving.
- **R-FRM-2** These fields are required. The form marks them and won't save without them:
  - Organization: name
  - Contact: name and organization
  - Deal: name, organization, stage and value
  - Activity: type, at least one of contact or deal, description, and when it happened
- **R-FRM-3** If an email address is given, it must look like `name@domain.tld`. The form says so if it doesn't.
- **R-FRM-4** A deal's value is a whole or decimal number of 0 or more, in US dollars. Its probability is a whole number from 0 to 100.
- **R-FRM-5** In the deal form, the main contact picker lists only the contacts of the chosen organization. Changing the organization clears a main contact who doesn't belong to it.
- **R-FRM-6** The backend checks the same rules and answers with a 422 error and a message for each field. The form shows those messages next to the fields.
- **R-FRM-7** The forms open with sensible defaults:
  - A new contact starts with the status Lead.
  - A new deal starts at New, with the probability of 10% and no close date.
  - An activity starts as a Note dated now.

### 2.5 Deleting

- **R-DEL-1** Delete opens a confirmation dialog. The dialog names the record and says, with counts, what happens to the records linked to it:
  - Organization: "Delete Acme Ltd? This also deletes 4 contacts, 3 deals and 17 activities. This can't be undone."
  - Contact: "Delete Jane Smith? This also deletes 6 activities. 2 deals will be kept with no main contact. This can't be undone."
  - Deal: "Delete Acme renewal? This also deletes 9 activities, including stage changes. This can't be undone."
- **R-DEL-2** The counts come from the backend (`GET /api/{kind}/{id}/delete-impact`), so they match exactly what the delete will do.
- **R-DEL-3** Deleting follows the rules in the intent, with the change for activities linked to both a contact and a deal in decision 5. Each delete happens in one database transaction.
- **R-DEL-4** After a delete from a record page, the app goes back to the list. Nothing can be undone.

### 2.6 Organizations

- **R-ORG-1** The fields are a name (required), a website, an industry and notes. The website is shown as a link that opens in a new tab.
- **R-ORG-2** An organization's page shows:
  - its details, which can be edited
  - its contacts, in a compact table
  - its deals, in a compact table with stage badges and the late badge
  - summary figures: open deals, open value and won value

  An "Add contact" or "Add deal" here opens a form with the organization already chosen.

### 2.7 Contacts

- **R-CON-1** The fields are a name (required), an email, a phone, a job title, an organization (required) and a status: Lead, Qualified or Customer.
- **R-CON-2** A contact's page shows:
  - their details and status badge
  - a link to their organization
  - the deals where they are the main contact
  - their timeline, which includes activities logged on those deals (R-ACT-4)

  A "Log activity" button sits at the top of the timeline.

### 2.8 Deals

- **R-DEAL-1** The fields are a name (required), an organization (required), a main contact (optional, and from that organization only), a stage (required), a value in USD (required), a probability (0–100) and a close date.
- **R-DEAL-2** Stages and their usual probability of close:

  | Stage | Probability |
  |---|---|
  | New | 10% |
  | Qualified | 25% |
  | Proposal | 50% |
  | Negotiation | 75% |
  | Won | 100% |
  | Lost | 0% |

- **R-DEAL-3** When a deal's stage changes, by dragging or in the form, it takes the new stage's probability, unless the same save sets the probability by hand (decision 7). A probability set by hand is kept until the stage changes again.
- **R-DEAL-4** Moving to Won or Lost doesn't change the close date.
- **R-DEAL-5** A deal is **late** when its stage is not Won or Lost and its close date is before today. A deal with no close date is never late.
- **R-DEAL-6** **Expected revenue** is the value times the probability ÷ 100.
- **R-DEAL-7** Every change of stage writes a `stage_change` activity, such as "Moved from Proposal to Negotiation", in the same transaction. A newly created deal does not write one.
- **R-DEAL-8** A deal's page shows:
  - its details and stage badge
  - value, probability and expected revenue
  - the close date, with the late badge if it applies
  - links to its organization and main contact
  - its timeline, with a "Log activity" button

### 2.9 Pipeline

- **R-PIPE-1** The deals are shown as cards on a board, with six columns in stage order. Each card shows, from top to bottom:
  - the value, large
  - the probability and the expected revenue, such as "50% · $42,000 expected"
  - the deal's name
  - the organization
  - the close date
  - the main contact's initials and first name, or "No contact"

  Late cards have a Raspberry "Late" pill in the top right corner, a light Raspberry tint and their close date in the Raspberry text shade. They have no outline and no one-sided border, which the brand rules out. Cards in the Won and Lost columns are shown quieter, with a paler background and no shadow.
- **R-PIPE-2** Dragging a card to another column changes the deal's stage and probability, and writes the stage-change entry. Dragging within a column changes the card's place. A card can be dropped anywhere in a column, including the very top, the very bottom and an empty column. It stays where it was dropped after a refresh.
- **R-PIPE-3** The order is stored as a `position` within each stage. A move sends a single request, `PATCH /api/deals/{id}/move {stage, index}`. The server puts the deal at that index and renumbers the column in one transaction.
- **R-PIPE-4** The board's header shows the total value and expected revenue of the open deals. Each column shows its card count, total value and expected revenue. All of these figures are worked out from the client's data, so they change the moment a card is dropped, before the server answers.
- **R-PIPE-5** If a move fails on the server, the card goes back to where it was and a short error message appears.
- **R-PIPE-6** Each column has an "Add deal" button. It opens the deal form with that stage already chosen. The new card goes to the bottom of the column.
- **R-PIPE-7** Clicking a card, as opposed to dragging it, opens the deal's page. Cards can also be moved with the keyboard: focus a card, press Space, move it with the arrow keys and press Space again.
- **R-PIPE-8** Above the board, three filter chips narrow the cards shown: "All deals", "Late only" (with its count) and "Closing this month". A filter hides the cards that don't match. The board's and the columns' totals still cover every deal, so the figures don't change when a filter is chosen. Cards can be dragged while a filter is on.

### 2.10 Activities and follow-ups

- **R-ACT-1** An activity has:
  - a type: Note, Call or Email (stage changes are written by the system, decision 6)
  - a contact or a deal, or both
  - a description (required)
  - when it happened (`occurred_at`, a date and time, required)
  - optionally, a follow-up date and a done flag
- **R-ACT-2** An activity is logged from a contact or deal page. The contact or deal is filled in already, and the other can be chosen too.
- **R-ACT-3** A timeline lists entries with the newest first, by `occurred_at`. Each entry shows an icon for its type, the description, when it happened and its follow-up, if any. The follow-up is marked Overdue, Due or Done. Notes, calls and emails have Edit, Delete and "Mark done" actions.
- **R-ACT-4** A contact's timeline shows the activities logged on that contact, and also the activities logged on deals where they are now the main contact. Stage changes are included.
- **R-ACT-5** A follow-up that isn't done is **overdue** if its date is before today, and **upcoming** if its date is from today to 14 days ahead. Follow-ups further ahead, and those that are done, don't show on the dashboard.

### 2.11 Dashboard

- **R-DASH-1** The dashboard has four key figures, in a column beside the revenue chart:
  - **Revenue won this month**, with the change from last month
  - **Open pipeline**: the value and number of open deals
  - **Expected revenue**: the total of value × probability for open deals
  - **Win rate**: won ÷ (won + lost), counting deals closed in the last 12 months
- **R-DASH-2** A **line chart** shows revenue won by month, for the 12 months up to and including this one, by close date.
- **R-DASH-3** A **bar chart** shows the number of deals won by month over the same 12 months. On the same axis, it shows the deals lost, as a second series in Cerulean, for context.
- **R-DASH-4** A **sales funnel** shows how much value reaches each stage. For each open stage it shows the total value of the open deals at that stage or a later one, plus deals won. It is drawn as a funnel: one band for each stage, narrowing from New to Won, with the stage's name on the band and its value and number of deals beside it. A separate panel, **Open pipeline by stage**, shows the open value at each open stage as a bar, with its count and amount.
- **R-DASH-5** **Follow-ups** lists overdue items first and then upcoming ones, each by date. Each item shows the activity's description, the contact or deal it relates to (as a link) and its date. Each item has a "Done" checkbox that removes it right away. Items are shown as small cards in two columns. Overdue cards have a light Raspberry tint and say "Overdue".
- **R-DASH-6** **Recent activity** shows the 10 newest activities of any type, including stage changes, each linked to its record.
- **R-DASH-7** Every figure on the dashboard is worked out by the backend from the current data, in `GET /api/dashboard`. The dashboard loads that again whenever it is opened, so marking a deal won or adding a follow-up shows up there.
- **R-DASH-8** The page opens with a greeting: the date, then one line in Instrument Serif. The line is "Good morning.", "Good afternoon." or "Good evening.", followed by the first of these that's true:
  - "{Month} is your best month of the last 12.", if this month's revenue won is the highest of the 12 months
  - "{n} follow-ups are overdue.", if any are
  - "{n} deals are running late.", if any are
  - "Here's where sales stand."

  One phrase of it is set in the Sea Green text shade.

### 2.12 Sample data

- **R-SEED-1** The sample data has:
  - 12 organizations across at least 6 industries: software, manufacturing, healthcare, retail, logistics, finance, education and hospitality
  - 30 contacts, with at least 8 leads, 8 qualified contacts and 8 customers
  - 30 deals across all six stages, including about 8 won and 4 lost spread over the past 12 months, at least 3 late deals, and open deals closing within the next 1 to 4 months
  - 60 activities, with at least 4 overdue follow-ups, at least 4 upcoming follow-ups, a few done, and stage-change entries consistent with each deal's stage
- **R-SEED-2** The names and amounts are realistic, made up, and the same on every reset. Every date is relative to the day the seed runs (decision 9). Deal values range from about $5,000 to $250,000.
- **R-SEED-3** Every rule above holds in the sample data:
  - main contacts belong to the deal's organization
  - probabilities match their stages, except for one or two deals with a probability set by hand
  - each stage's cards have their own positions

## 3. Design

### 3.1 Architecture

```
browser ──HTTP/JSON──> FastAPI (backend/, :8000) ──SQLAlchemy Core──> SQLite (data/accountable.db)
   ▲
   └── Vite dev server (frontend/, :5173) serves React and proxies /api to :8000
```

- The root `package.json` has `frontend` as an npm workspace. Its scripts:
  - `dev`: uses `concurrently` to run `uv run uvicorn backend.main:app --reload --port 8000` and `npm -w frontend run dev`
  - `seed`: runs `uv run python -m backend.seed`
  - `gen:api`: runs `npm -w frontend run gen:api`, which writes the frontend's API types from the backend's OpenAPI description
  - `test`: runs `npm -w frontend run test`, then `uv run pytest`, then `playwright test`
- The database path comes from `ACCOUNTABLE_DB`, and defaults to `data/accountable.db`. `data/` is listed in `.gitignore`. The tests set it to a temporary file, and the Playwright web server uses `data/test.db`, which it seeds first.
- SQLite runs with `PRAGMA foreign_keys = ON`. Deletes are done explicitly in each feature's module, inside a transaction, so that the counts in the delete preview and the rule in decision 5 are under our control. The database's foreign keys are a safety net.

### 3.2 Data model (SQLAlchemy Core tables)

| Table | Columns |
|---|---|
| `organizations` | `id` PK, `name` text not null, `website` text, `industry` text, `notes` text, `created_at`, `updated_at` |
| `contacts` | `id` PK, `name` not null, `email`, `phone`, `job_title`, `organization_id` FK→organizations not null, `status` enum(`lead`,`qualified`,`customer`) not null, `created_at`, `updated_at` |
| `deals` | `id` PK, `name` not null, `organization_id` FK not null, `main_contact_id` FK→contacts null, `stage` enum(`new`,`qualified`,`proposal`,`negotiation`,`won`,`lost`) not null, `value` numeric(12,2) not null ≥ 0, `probability` int 0–100 not null, `close_date` date null, `position` int not null, `created_at`, `updated_at` |
| `activities` | `id` PK, `type` enum(`note`,`call`,`email`,`stage_change`) not null, `contact_id` FK null, `deal_id` FK null, `description` text not null, `occurred_at` datetime not null, `follow_up_date` date null, `follow_up_done` bool not null default false, `created_at`, `updated_at`; check (`contact_id` is not null or `deal_id` is not null) |

There are indexes on every foreign key, on `(stage, position)` and on `follow_up_date`. Money is stored as a numeric value and sent in JSON as a number of dollars with two decimal places.

The backend checks that a deal's main contact belongs to the deal's organization. If it doesn't, the backend answers with a 422 error.

### 3.3 API

Everything is under `/api` and is JSON. Lists return every row. The models are defined with Pydantic.

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | Create, read, update and delete organizations. A single organization comes with its contacts, its deals and summary figures. |
| `GET /organizations/{id}/delete-impact` | `{contacts, deals, activities}` |
| `GET/POST /contacts` (`?status=`), `GET/PUT/DELETE /contacts/{id}` | A single contact comes with their organization and their deals. |
| `GET /contacts/{id}/timeline` | The contact's activities, plus the activities on the deals where they are the main contact, newest first |
| `GET /contacts/{id}/delete-impact` | `{activities, deals_unlinked}` |
| `GET/POST /deals`, `GET/PUT/DELETE /deals/{id}` | Each deal includes `expected_revenue` and `is_late`, worked out on the server. |
| `PATCH /deals/{id}/move` | `{stage, index}`. Moves the card and applies the probability and stage-change rules. Returns the column or columns that changed. |
| `GET /deals/{id}/timeline`, `GET /deals/{id}/delete-impact` | `{activities}` |
| `POST /activities`, `PUT/DELETE /activities/{id}` | A `stage_change` can't be created, edited or deleted here. Trying returns a 400 error. |
| `PATCH /activities/{id}/done` | `{done}` |
| `GET /dashboard` | Key figures, `monthly[12] {month, won_count, won_revenue, lost_count}`, `funnel[]`, `pipeline_by_stage[]`, `follow_ups {overdue[], upcoming[]}` and `recent[10]` |

The frontend sends `?today=YYYY-MM-DD` with any request whose answer depends on the date, so "today" means the user's local date (decision 10). The server uses its own date when the parameter isn't sent.

Backend layout: `backend/` is the Python package, grouped by feature. It holds:

- `main.py`, which creates the app, mounts each feature's router under `/api`, and runs the seed when the database is new
- `db.py`, with the database path, the engine and the tables
- `rules.py`, with the rules several features share: the stages and their usual probabilities, "today", and late, overdue and upcoming
- `organizations.py`, `contacts.py`, `deals.py`, `activities.py` and `dashboard.py`, one module for each feature. Each holds its Pydantic schemas, its rules and queries as plain functions, and a thin router that calls them. `deals.py` also holds the pipeline: the board and moving a card.
- `seed.py`

A module that grows too big becomes a folder of the same name, such as `deals/`, at that point and not before. There is no CORS setup, because Vite forwards `/api` to the backend.

The tests live in `backend/tests/`.

### 3.4 Frontend

These are popular, well-supported libraries, as the tech stack asks:

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query (refetches after each change; the pipeline updates the board before the server answers) |
| Tables | TanStack Table (sorting, filtering, paging) |
| Forms and validation | React Hook Form with Zod |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`, with keyboard support) |
| Dialogs and menus | Radix UI primitives |
| Icons | lucide-react |
| Fonts | `@fontsource/instrument-sans`, `@fontsource/instrument-serif` and `@fontsource/jetbrains-mono` |
| Dates | date-fns |

Frontend layout: `frontend/src/` holds:

- `api/`, the typed client, the types generated from the backend's OpenAPI description by `openapi-typescript` (`schema.ts`, never edited by hand), and one set of query hooks for each kind of record
- `components/`, for the shared pieces: DataTable, FormDialog, ConfirmDelete, StageBadge, LateBadge, EmptyState and Toast
- `features/`, for the dashboard, organizations, contacts, deals, activities (Timeline and ActivityForm) and pipeline
- `lib/`, for money and date formatting, and the stage order with its colors and usual probabilities
- `styles/`, for the design tokens as CSS variables

Styling uses plain CSS with CSS variables (CSS modules for each component), so the brand tokens live in one place. Business rules live only in the backend: each deal comes from the API with `is_late` and `expected_revenue`. The frontend keeps the usual stage probabilities only so the pipeline can update a moved card before the server answers, and the server's answer then replaces them.

### 3.5 Visual design

The design follows the brand skill. The brand takes priority over general design guidance. The shell and the dashboard follow mockup B, and the pipeline follows mockup C (decision 15). The reference for both is `docs/mockups/d-chosen.html` and its screenshot.

#### Color tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Panels, cards, tables and dialogs: rounded 14 px, no outline, a soft shadow `0 1px 2px rgba(7,59,76,.05), 0 6px 20px rgba(7,59,76,.06)` |
| `--ink` | `#073B4C` Midnight | Body text and headings (10.9:1 on `--bg`) |
| `--ink-muted` | `#5B7680` | Secondary text (4.8:1 on white) |
| `--rail` | `#073B4C` Midnight | The navigation rail. Its text is Sea Mist `#CDD8DB`, and the current section is a Sea Green tint with `#5BF0C6` text. |
| `--sea` / `--sea-text` | `#06D6A0` / `#047A5B` | Primary fills and the Save button (Midnight text) / green text |
| `--marigold` / `--marigold-text` | `#FFC145` / `#8A5D00` | Fills / text |
| `--coral` / `--coral-text` | `#F78C6B` / `#B8492A` | Fills / text |
| `--cerulean` / `--cerulean-text` | `#118AB2` / `#0D6E8F` | Information, links, focus rings / text |
| `--raspberry` / `--raspberry-text` | `#EF476F` / `#C62A50` | Late, overdue and the Delete button / text |

Stage colors, following decision 4:

| Stage | Color for marks (charts, bars, dots) | Fill and text for a heading or a funnel band |
|---|---|---|
| New | Cerulean `#118AB2` | `#0D6E8F`, white text (5.8:1) |
| Qualified | Marigold `#FFC145` | Marigold, Midnight text (7.5:1) |
| Proposal | Coral `#F78C6B` | Coral, Midnight text (5.1:1) |
| Negotiation | `#05A57C`, Sea Green mixed toward Midnight | `#047A5B`, white text (5.3:1) |
| Won | Sea Green `#06D6A0` | Sea Green, Midnight text (6.4:1) |
| Lost | Slate `#5B7680` | Slate, white text (4.8:1) |

Stage badges are pills with a 15% tint of the stage color as their background and the darker text shade as their text.

Chart series follow the brand's order. Revenue won is Sea Green. Deals won are Sea Green and deals lost are Cerulean. The funnel uses each stage's color.

#### Type

- **Body and headings:** Instrument Sans, in 14 px and 16 px, with 34 px page titles. Dashboard figures are 30 px, and the first is 40 px.
- **Numbers:** all amounts, percentages, dates in tables and IDs are set in JetBrains Mono, with tabular figures and right alignment in tables.
- **Accent:** Instrument Serif is used sparingly: for the dashboard greeting, at 44 px (R-DASH-8); in italics at 19 px for the line under the pipeline's title; and for the empty-state messages.

#### Layout and components

- **Rail:** 96 px wide, Midnight, the full height of the window. At the top is the Accountable mark, a Sea Green rounded square. Below it are the five sections, each a lucide icon over its name in 10.5 px. The current section has a Sea Green tint behind it. Nothing sits at the bottom, because there are no user accounts.
- **Pages:** the content area has a small uppercase line above the title, the title or greeting itself, and the main action, such as "Add deal", on the right. Panels are 18 px rounded with 24 px gaps between them.
- **Dashboard (mockup B):**
  - the greeting (R-DASH-8), with "Add deal" on the right
  - a hero panel: on the left, a 300 px column with a light Sea Green tint holding the four key figures, the first one at 40 px; on the right, the revenue line chart across the rest of the width
  - a row of three panels: the sales funnel, with its figures beside the bands; deals won and lost; and open pipeline by stage
  - a row of two panels: follow-ups, as cards in two columns, and recent activity, as a list with a round icon for each type and the time on the right
- **Pipeline (mockup C):**
  - The header has the title "Pipeline" with an italic Instrument Serif line under it ("Drag a card to move a deal on. Figures update as you drop it."). On the right are the open pipeline and its deal count, the expected revenue in the Sea Green text shade, and "Add deal".
  - Below it are the filter chips (R-PIPE-8).
  - The column headings join up as a row of chevrons, each filled with its stage's color (see the stage colors table). Each shows the stage name, a count pill and "{value} · {expected} expected".
  - The cards sit in six equal columns under the chevrons, with an "Add deal" button at the bottom of each column. When the window is too narrow for six columns of 200 px, the board scrolls sideways.
  - A card being dragged tilts slightly and lifts with a stronger shadow. Where it will land is shown by a 4 px Cerulean line between cards.
  - Totals change in place, with a short number animation.
- Tables have rows 44 px tall, a hover tint and the Edit and Delete actions as icon buttons at the end of each row.
- Dialogs are 520 px wide. Destructive buttons are Raspberry with white bold text.
- There are no gradient fills, except a single subtle area fill under the revenue line. There are no one-sided borders, and no line under the page header.

#### Words

The text follows the brand's tone: plain business English, short labels, no jargon and no exclamation marks.

- **Buttons:** "Add deal", "Save", "Cancel", "Delete", "Log activity" and "Mark done".
- **Money:** always shown with its currency, such as `$48,500` (decision 11).
- **Dates in tables:** `12 Jan 2027`.
- **Relative dates in timelines:** "3 days ago". The exact date and time is shown on hover.

### 3.6 Testing

- **Backend (pytest)** covers:
  - each delete rule and its preview counts, including decision 5
  - the probability rules, including decision 7
  - moving cards, renumbering positions and the stage-change entries
  - late and expected revenue
  - checking that the main contact belongs to the organization
  - the dashboard figures, checked against a small fixture whose answers are known
  - the seed meeting R-SEED-1 and R-SEED-3
- **Frontend (Vitest and Testing Library)** covers:
  - money and date formatting
  - the stage table
  - the board's totals before the server answers
  - the form checks
  - the contact picker narrowing to the organization's contacts
- **End to end (Playwright with the installed Chrome)** starts the app on the test database and covers:
  - landing on the dashboard with sample data
  - adding, searching, sorting, paging, editing and deleting each kind of record, with the confirmation counts
  - the contact status filter
  - dragging a card between columns and within a column, and checking it's still there after a refresh
  - the totals updating
  - adding a deal from a column
  - logging an activity with a follow-up and seeing it on the dashboard, then marking it done
  - a deal marked won showing in the dashboard figures
  - the late badges
  - no console errors on any page

Passing tests isn't enough to call the MVP done. Success criterion 8 also asks for the check by hand (decision 14).

## 4. Build order

1. Scaffold the root `package.json`, the workspace, `pyproject.toml` and `uv`, and get `npm run dev`, `npm test` and `npm run seed` running.
2. The database tables, the seed and the API, with the backend tests.
3. The app shell, the brand tokens and fonts, and the shared DataTable and dialogs.
4. Organizations, Contacts and Deals: their tables, forms, record pages and deletes.
5. Activities, timelines and follow-ups.
6. Pipeline.
7. Dashboard.
8. End-to-end tests, the check by hand in a browser, and an update to `docs/STATUS.md`.
