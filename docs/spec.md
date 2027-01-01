# Spec: Accountable

This spec describes the whole product as it stands today: what it's for, what it does and how it's designed. It is the authority on how Accountable behaves. A change that alters the product updates this spec as part of the same change, so that the two always match.

The stack is in `docs/TECH_STACK.md` and the brand is in the `brand` skill (`.claude/skills/brand/SKILL.md`). Requirement IDs (R-…), decision numbers and section numbers are cited in code comments and tests, so they stay the same when this document is edited. A retired number isn't used again.

## 1. The product

### 1.1 The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### 1.2 What Accountable is

Accountable is a business management system. Today it's a sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It's meant to grow into a full Business OS, including ERP. It should feel sharp, modern and professional, and be a pleasure to use, including for someone non-technical.

It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance, and what needs following up
- **Organizations**: the companies we do business with
- **Contacts**: the people we deal with, including leads and customers
- **Deals**: the potential sales
- **Pipeline**: the deals as cards on a board, one column per stage

And four kinds of record:

- An **organization** has many contacts and many deals.
- A **contact** belongs to one organization. A lead is a contact with the status Lead, so there's no separate list of leads.
- A **deal** is with one organization, and can have one of its contacts as the main contact.
- An **activity** is something that happened, or needs to happen, with a contact, a deal or both.

### 1.3 Limits

The product doesn't have: sign-in, user accounts or several users; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; editable pipeline stages; importing or exporting data; or undo.

It's designed for a laptop or desktop screen of 1280 px wide or more. It's still usable at 1024 px. It has a light mode, which is the default, and a dark mode (section 2.13).

## 2. Requirements

Each requirement has an ID so that tests and reviews can refer to it.

### 2.1 Running the app

- **R-RUN-1** `npm run dev` starts the backend and the frontend together on Mac, Linux and Windows, and prints the address to open. The address is `http://localhost:5173`, and the API runs on `http://localhost:8000`.
- **R-RUN-2** The first time the app starts, if there is no database, the backend creates one and fills it with the sample data. Later starts leave the data alone, even if every record has been deleted.
- **R-RUN-3** `npm run seed` deletes all the data and loads the sample data again. It works whether the app is running or not.
- **R-RUN-4** `npm test` runs the frontend unit tests, the backend unit tests and the end-to-end tests, and fails if any of them fails, or if the unit tests cover less than 65% of the frontend or the backend. The tests use their own database files and ports, so they never touch the user's data or a running app.
- **R-RUN-5** Nothing at runtime needs the internet: no font, script or image is loaded from a CDN. Saving and loading carry on if the network drops while the app is open.
- **R-RUN-6** Every change to a record is saved to SQLite as soon as it's made, and is still there after a browser refresh and after the app restarts.

### 2.2 Navigation and layout

- **R-NAV-1** A dark navigation rail on the left lists the five sections, each with an icon and its name, with Dashboard first. Opening `/` lands on the Dashboard.
- **R-NAV-2** Every record has its own address (`/organizations/:id`, `/contacts/:id` and `/deals/:id`), so the browser's back button and refresh both work. An unknown address, or a record that no longer exists, shows a short message.
- **R-NAV-3** Every record page has a link back to its list, links to the records it's linked to, and Edit and Delete buttons.

### 2.3 Tables (Organizations, Contacts, Deals)

- **R-TBL-1** Each table has a search box. As you type, it filters rows by the text columns, ignoring case:
  - Organizations: name, industry and website
  - Contacts: name, email, job title and organization
  - Deals: name, organization and main contact
- **R-TBL-2** Tables open sorted by name. Clicking a column heading sorts by that column, and a second click reverses the order. The heading shows an arrow for the current order. Stages and statuses sort in their own order, not by the alphabet, and empty values come last.
- **R-TBL-3** Rows come 25 to a page, with previous and next buttons and a line such as "26–50 of 61". Searching, sorting or filtering goes back to page 1. Saving a change doesn't.
- **R-TBL-4** An "Add" button above each table opens the form for a new record.
- **R-TBL-5** Each row has Edit and Delete actions. Clicking anywhere else on the row opens the record's page, except on a link, which goes where it says.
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

- **R-FRM-1** Adding and editing happen in a modal dialog. The form has Save and Cancel buttons. Escape and Cancel close it without saving. A click outside the dialog doesn't close it, so that nothing typed is lost by accident. After saving, a short message confirms it.
- **R-FRM-2** These fields are required. The form marks them and won't save without them:
  - Organization: name
  - Contact: name and organization
  - Deal: name, organization, stage and value
  - Activity: type, at least one of contact or deal, description, and when it happened
- **R-FRM-3** If an email address is given, it must look like `name@domain.tld`. The form says so if it doesn't.
- **R-FRM-4** A deal's value is a whole or decimal number of 0 or more, in US dollars, with up to two decimal places. It can be typed with a dollar sign and commas. Its probability is a whole number from 0 to 100.
- **R-FRM-5** A deal's main contact must belong to the deal's organization:
  - The main contact picker lists only the contacts of the chosen organization. Changing the organization clears a main contact who doesn't belong to it.
  - A contact can't be moved to another organization while they're the main contact on any deal. The form says how many deals block the move.
- **R-FRM-6** The backend checks the same rules and answers with a 422 error and a message for each field. The form shows those messages next to the fields.
- **R-FRM-7** The forms open with sensible defaults:
  - A new contact starts with the status Lead.
  - A new deal starts at New, with the probability of 10% and no close date.
  - An activity starts as a Note dated now.

### 2.5 Deleting

- **R-DEL-1** Delete opens a confirmation dialog, which is the only safeguard, because nothing can be undone. The dialog names the record and says, with counts, what happens to the records linked to it. It leaves out counts of zero:
  - Organization: "Delete Acme Ltd? This also deletes 4 contacts, 3 deals and 17 activities. This can't be undone."
  - Contact: "Delete Jane Smith? This also deletes 6 activities. 2 deals will be kept with no main contact. This can't be undone."
  - Deal: "Delete Acme renewal? This also deletes 9 activities, including stage changes. This can't be undone."
  - Activity: "Delete this note? This can't be undone."
- **R-DEL-2** The counts come from the backend (`GET /api/{kind}/{id}/delete-impact`), so they match exactly what the delete will do.
- **R-DEL-3** Each delete happens in one database transaction, and does this to linked records:
  - **Organization:** its contacts and deals are deleted too, along with their activities.
  - **Contact:** their activities are deleted. Deals where they were the main contact stay, with no main contact.
  - **Deal:** its activities, including its stage changes, are deleted.

  An activity linked to both a contact and a deal goes with the deal, not the contact (decision 5).
- **R-DEL-4** After a delete from a record page, the app goes back to the list.

### 2.6 Organizations

- **R-ORG-1** The fields are a name (required), a website, an industry and notes. The website is shown as a link that opens in a new tab, and works whether or not it was typed with `https://`.
- **R-ORG-2** An organization's page shows:
  - its details, which can be edited
  - its contacts, in a compact table
  - its deals, in a compact table with stage badges and the late badge, open deals first
  - summary figures: open deals, open value and won value

  An "Add contact" or "Add deal" here opens a form with the organization already chosen.

### 2.7 Contacts

- **R-CON-1** The fields are a name (required), an email, a phone, a job title, an organization (required) and a status: Lead, Qualified or Customer.
- **R-CON-2** A contact's page shows:
  - their details and status badge, with the email and phone as links
  - a link to their organization
  - the deals where they are the main contact
  - their timeline, which includes activities logged on those deals (R-ACT-4)

  A "Log activity" button sits at the top of the timeline.

### 2.8 Deals

- **R-DEAL-1** The fields are a name (required), an organization (required), a main contact (optional, and from that organization only), a stage (required), a value in USD (required), a probability (0–100) and a close date. The close date is the expected date while the deal is open, and the actual date once it's won or lost.
- **R-DEAL-2** Stages and their usual probability of close:

  | Stage | Probability |
  |---|---|
  | New | 10% |
  | Qualified | 25% |
  | Proposal | 50% |
  | Negotiation | 75% |
  | Won | 100% |
  | Lost | 0% |

  The first four are the open stages.
- **R-DEAL-3** When a deal's stage changes, by dragging or in the form, it takes the new stage's probability, unless the same save sets the probability by hand (decision 7). A probability set by hand is kept until the stage changes again.
- **R-DEAL-4** Moving to Won or Lost doesn't change the close date. It can be edited by hand.
- **R-DEAL-5** A deal is **late** when its stage is not Won or Lost and its close date is before today. A deal with no close date is never late.
- **R-DEAL-6** **Expected revenue** is the value times the probability ÷ 100, rounded to the cent.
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
  - the close date, or "No close date"
  - the main contact's initials and first name, or "No contact"

  Late cards have a Raspberry "Late" pill in the top right corner, a light Raspberry tint and their close date in the Raspberry text shade. Cards in the Won and Lost columns are shown quieter, with a paler background, a smaller value and no shadow.
- **R-PIPE-2** Dragging a card to another column changes the deal's stage and probability, and writes the stage-change entry. Dragging within a column changes the card's place only. A card can be dropped anywhere in a column, including the very top, the very bottom and an empty column. It stays where it was dropped after a refresh. Escape puts back a card that's being dragged.
- **R-PIPE-3** The order is stored as a `position` within each stage. A move sends a single request, `PATCH /api/deals/{id}/move {stage, index}`. The server puts the deal at that index and renumbers the columns in one transaction. A deal whose stage is changed in the form goes to the bottom of its new column.
- **R-PIPE-4** The board's header shows the total value and expected revenue of the open deals. Each column shows its card count, total value and expected revenue. All of these figures are worked out from the client's data, so they change the moment a card is dropped, before the server answers.
- **R-PIPE-5** If a move fails on the server, the card goes back to where it was and a short error message appears.
- **R-PIPE-6** Each column has an "Add deal" button. It opens the deal form with that stage already chosen. The new card goes to the bottom of the column. The "Add deal" button in the header starts at New.
- **R-PIPE-7** Clicking a card, as opposed to dragging it, opens the deal's page, and so does pressing Enter on it. Cards can also be moved with the keyboard: focus a card, press Space, move it with the arrow keys and press Space again. Moves are announced to screen readers.
- **R-PIPE-8** Above the board, three filter chips narrow the cards shown: "All deals", "Late only" (with its count) and "Closing this month", which shows open deals only. A filter hides the cards that don't match. The board's and the columns' totals still cover every deal, so the figures don't change when a filter is chosen. Cards can be dragged while a filter is on.

### 2.10 Activities and follow-ups

- **R-ACT-1** An activity has:
  - a type: Note, Call or Email (stage changes are written by the system, decision 6)
  - a contact or a deal, or both
  - a description (required)
  - when it happened (`occurred_at`, a date and time, required)
  - optionally, a follow-up date and a done flag
- **R-ACT-2** An activity is logged from a contact or deal page. The contact or deal is filled in already, and the other can be chosen too, from the same organization.
- **R-ACT-3** A timeline lists entries with the newest first, by `occurred_at`. Each entry shows an icon for its type, the description, when it happened, links to the other records it's on, and its follow-up, if any. The follow-up is marked Overdue, Due or Done. Notes, calls and emails have Edit, Delete and "Mark done" actions. A follow-up marked done by mistake can be reopened in the edit form.
- **R-ACT-4** A contact's timeline shows the activities logged on that contact, and also the activities logged on deals where they are now the main contact. Stage changes are included.
- **R-ACT-5** A follow-up that isn't done is **overdue** if its date is before today, and **upcoming** if its date is from today to 14 days ahead. Follow-ups further ahead, and those that are done, don't show on the dashboard.

### 2.11 Dashboard

- **R-DASH-1** The dashboard has four key figures, in a column beside the revenue chart:
  - **Revenue won this month**, with the percentage change from last month, or "Nothing won in {last month}"
  - **Open pipeline**: the value and number of open deals
  - **Expected revenue**: the total of value × probability for open deals
  - **Win rate**: won ÷ (won + lost), counting deals closed in the last 12 months, or a dash if none closed
- **R-DASH-2** A **line chart** shows revenue won by month, for the 12 months up to and including this one, by close date. A won or lost deal with no close date isn't in any month, so it doesn't count in the monthly charts, the revenue won or the win rate.
- **R-DASH-3** A **bar chart** shows the number of deals won by month over the same 12 months. On the same axis, it shows the deals lost, as a second series in Cerulean, for context.
- **R-DASH-4** A **sales funnel** shows how much value reaches each stage. For each open stage it shows the total value of the open deals at that stage or a later one, plus all deals won. It is drawn as a funnel: one band for each stage, narrowing from New to Won, with the stage's name on the band and its value and number of deals beside it. A separate panel, **Open pipeline by stage**, shows the open value at each open stage as a bar, with its count and amount.
- **R-DASH-5** **Follow-ups** lists overdue items first and then upcoming ones, each by date. Each item shows the activity's description, the deal it relates to, or else the contact (as a link), and its date. Each item has a "Done" checkbox that removes it right away. If that can't be saved, the item comes back with an error message. Items are shown as small cards in two columns. Overdue cards have a light Raspberry tint and say "Overdue".
- **R-DASH-6** **Recent activity** shows the 10 newest activities of any type, including stage changes, each linked to its record.
- **R-DASH-7** Every figure on the dashboard is worked out by the backend from the current data, in `GET /api/dashboard`. The dashboard loads that again whenever it is opened, so marking a deal won or adding a follow-up shows up there.
- **R-DASH-8** The page opens with a greeting: the date, then one line in Instrument Serif. The line is "Good morning.", "Good afternoon." (from 12:00) or "Good evening." (from 18:00), followed by the first of these that's true:
  - "{Month} is your best month of the last 12.", if this month's revenue won beats every one of the other 11 months. A tie doesn't count.
  - "{n} follow-ups are overdue.", if any are
  - "{n} deals are running late.", if any are
  - "Here's where sales stand."

  One phrase of it is set in the Sea Green text shade.
- **R-DASH-9** An "Add deal" button beside the greeting opens the form for a new deal.

### 2.12 Sample data

- **R-SEED-1** The sample data makes every screen look alive the first time the app starts. It has:
  - 12 organizations across at least 6 industries
  - 30 contacts, with at least 8 leads, 8 qualified contacts and 8 customers
  - 30 deals across all six stages: 8 won and 4 lost spread over the past 12 months, at least 3 late deals, and open deals closing within about the next 4 months
  - 60 activities, with at least 4 overdue follow-ups, at least 4 upcoming follow-ups, a few done, and stage-change entries consistent with each deal's stage
- **R-SEED-2** The names and amounts are realistic, made up, and the same on every reset. Every date is relative to the day the seed runs (decision 9). Deal values range from about $5,000 to $250,000.
- **R-SEED-3** Every rule above holds in the sample data:
  - main contacts belong to the deal's organization
  - probabilities match their stages, except for one or two deals with a probability set by hand
  - each stage's cards have their own positions

### 2.13 Dark mode

- **R-MODE-1** The app has a light mode and a dark mode. It starts in light mode, whatever the computer's own setting is, until the user chooses dark.
- **R-MODE-2** A toggle at the bottom of the navigation rail is on every page, including a page that's still loading, couldn't load or has nothing at its address. It switches the whole app at once, without reloading the page or losing anything on it, such as a search or a filter.
- **R-MODE-3** The choice is remembered in the browser, so it's still there after a refresh, on every page and after the app restarts. It isn't part of the sales data, so `npm run seed` leaves it alone, and another browser starts in light mode. If the browser can't store it, the toggle still works until the page is reloaded.
- **R-MODE-4** A page opens in the remembered mode from the start, with no flash of the other one.
- **R-MODE-5** Everything follows the mode: all five sections, the record pages, charts and their tooltips, forms, dialogs, short messages, and the parts the browser draws, such as scrollbars and date pickers.
- **R-MODE-6** The toggle works with the keyboard. Screen readers hear it as "Dark mode", and whether it's on.

## 3. Design

### 3.1 Architecture

```
browser ──HTTP/JSON──> FastAPI (backend/, :8000) ──SQLAlchemy Core──> SQLite (data/accountable.db)
   ▲
   └── Vite dev server (frontend/, :5173) serves React and proxies /api to :8000
```

- The root `package.json` has `frontend` as an npm workspace. Its scripts:
  - `dev`: uses `concurrently` to run the backend (uvicorn, with reload) and the Vite dev server
  - `seed`: runs `uv run python -m backend.seed`
  - `gen:api`: writes the frontend's API types from the backend's OpenAPI description. Run it after changing a schema in the backend.
  - `test`: runs `test:unit` (a type check, then Vitest), then `test:api` (pytest), then `test:e2e` (Playwright)
- The database path comes from `ACCOUNTABLE_DB`, and defaults to `data/accountable.db`. `data/` is listed in `.gitignore`.
- SQLite runs with `PRAGMA foreign_keys = ON`. Deletes are done explicitly in each feature's module, so that the counts in the delete preview and the rule in decision 5 are under our control. The database's foreign keys are a safety net.
- Each request is one database transaction. It's saved before the answer is sent, and undone if the request fails.

### 3.2 Data model (SQLAlchemy Core tables)

| Table | Columns |
|---|---|
| `organizations` | `id` PK, `name` text not null, `website` text, `industry` text, `notes` text, `created_at`, `updated_at` |
| `contacts` | `id` PK, `name` not null, `email`, `phone`, `job_title`, `organization_id` FK→organizations not null, `status` one of (`lead`,`qualified`,`customer`) not null, `created_at`, `updated_at` |
| `deals` | `id` PK, `name` not null, `organization_id` FK not null, `main_contact_id` FK→contacts null, `stage` one of (`new`,`qualified`,`proposal`,`negotiation`,`won`,`lost`) not null, `value` numeric(12,2) not null ≥ 0, `probability` int 0–100 not null, `close_date` date null, `position` int not null, `created_at`, `updated_at` |
| `activities` | `id` PK, `type` one of (`note`,`call`,`email`,`stage_change`) not null, `contact_id` FK null, `deal_id` FK null, `description` text not null, `occurred_at` datetime not null, `follow_up_date` date null, `follow_up_done` bool not null default false, `created_at`, `updated_at`; check (`contact_id` is not null or `deal_id` is not null) |

There are indexes on every foreign key, on `(stage, position)` and on `follow_up_date`. Money is stored as a numeric value, summed in the backend as decimals, and sent in JSON as a number of dollars.

### 3.3 API

Everything is under `/api` and is JSON. Lists return every row. The models are defined with Pydantic.

| Method and path | Purpose |
|---|---|
| `GET /health` | Says that the backend is running |
| `GET/POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | Create, read, update and delete organizations. A single organization comes with its contacts, its deals and summary figures. |
| `GET /organizations/{id}/delete-impact` | `{contacts, deals, activities}` |
| `GET/POST /contacts` (`GET` takes `?status=`), `GET/PUT/DELETE /contacts/{id}` | A single contact comes with their organization's name and their deals. |
| `GET /contacts/{id}/timeline` | The contact's activities, plus the activities on the deals where they are the main contact, newest first |
| `GET /contacts/{id}/delete-impact` | `{activities, deals_unlinked}` |
| `GET/POST /deals`, `GET/PUT/DELETE /deals/{id}` | Each deal includes `expected_revenue` and `is_late`, worked out on the server. The list is in board order: by stage, then by position. `probability` is sent only when it was set by hand (decision 7). |
| `PATCH /deals/{id}/move` | `{stage, index}`. Moves the card and applies the probability and stage-change rules. Returns the column or columns that changed. |
| `GET /deals/{id}/timeline` | The deal's activities, newest first |
| `GET /deals/{id}/delete-impact` | `{activities}` |
| `POST /activities`, `PUT/DELETE /activities/{id}` | A `stage_change` can't be created, edited or deleted here. Trying returns a 400 error. |
| `PATCH /activities/{id}/done` | `{done}`. Returns a 400 error if the activity has no follow-up. |
| `GET /dashboard` | `greeting`, `figures`, `monthly[12] {month, won_count, won_revenue, lost_count}`, `funnel[]`, `pipeline_by_stage[]`, `follow_ups {overdue[], upcoming[]}` and `recent[10]` |

A record that doesn't exist returns a 404 error with a message to show. A refused field returns a 422 error (R-FRM-6).

The frontend sends `?today=YYYY-MM-DD` with every request, so "today" means the user's local date (decision 10). The server uses its own date when the parameter isn't sent.

Backend layout: `backend/` is the Python package, grouped by feature. It holds:

- `main.py`, which creates the app, mounts each feature's router under `/api`, and runs the seed when the database is new
- `db.py`, with the database path, the engine and the tables
- `rules.py`, with the rules several features share: the stages and their usual probabilities, "today", and late, overdue and upcoming
- `organizations.py`, `contacts.py`, `deals.py`, `activities.py` and `dashboard.py`, one module for each feature. Each holds its Pydantic schemas, its rules and queries as plain functions, and a thin router that calls them. `deals.py` also holds the pipeline: the board and moving a card.
- `seed.py`
- `tests/`

A module that grows too big becomes a folder of the same name, such as `deals/`, at that point and not before. There is no CORS setup, because Vite forwards `/api` to the backend.

### 3.4 Frontend

The libraries, which are popular and well supported, as the tech stack asks:

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query (reads everything on screen again after each change; the pipeline updates the board before the server answers) |
| Tables | TanStack Table (sorting, filtering, paging) |
| Forms and validation | React Hook Form with Zod |
| Charts | Recharts. The funnel is drawn as SVG, because Recharts' funnel can't be laid out as the design needs. |
| Drag and drop | dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`, with keyboard support) |
| Dialogs and messages | Radix UI primitives (Dialog, AlertDialog and Toast) |
| Dark mode | None. CSS variables and a few lines of our own code are enough. |
| Icons | lucide-react |
| Fonts | `@fontsource/instrument-sans`, `@fontsource/instrument-serif` and `@fontsource/jetbrains-mono` |
| Dates | date-fns |

Frontend layout: `frontend/src/` holds:

- `api/`, the typed client, the types generated from the backend's OpenAPI description by `openapi-typescript` (`schema.ts`, never edited by hand), and one set of query hooks for each kind of record
- `components/`, for the shared pieces, such as DataTable, FormDialog, ConfirmDelete, StageBadge, LateBadge, EmptyState and Toast
- `features/`, for the dashboard, organizations, contacts, deals, activities (Timeline and ActivityForm) and pipeline
- `lib/`, for money and date formatting, form helpers, and the stage order with its colors and usual probabilities
- `styles/`, for the design tokens as CSS variables, with their light and dark values side by side in one file

Styling uses plain CSS with CSS variables (CSS modules for each component), so the brand tokens live in one place. Dark mode gives the tokens other values, and components have no dark rules of their own. A color that differs between the modes, including a tint, is always a token.

Business rules live in the backend: each deal comes from the API with `is_late` and `expected_revenue`. The frontend repeats two things for a quick response: the field checks in the forms, and the usual stage probabilities, so that the deal form can show them and the pipeline can update a moved card before the server answers. The server's answer always wins.

### 3.5 Visual design

The design follows the brand skill, which takes priority over general design guidance. `docs/mockups/d-chosen.html` is the mockup the shell, dashboard and pipeline were built from. Where it differs from this spec, this spec is right.

#### Color tokens

These are the light mode values. The dark ones are in [Dark mode colors](#dark-mode-colors).

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Panels, cards, tables and dialogs. Panels and cards have no outline and a soft shadow, `0 1px 2px rgba(7,59,76,.05), 0 6px 20px rgba(7,59,76,.06)`. |
| `--ink` | `#073B4C` Midnight | Body text and headings (10.9:1 on `--bg`) |
| `--ink-muted` | `#536C76` | Secondary text, and the text of the Lost badge (5.6:1 on white, 5.0:1 on `--bg`, and at least 4.6:1 on tints) |
| `--rail` | `#073B4C` Midnight | The navigation rail. Its text is Sea Mist `#CDD8DB`, and the current section is a Sea Green tint with `#5BF0C6` text. |
| `--sea` / `--sea-text` | `#06D6A0` / `#047A5B` | Primary fills and the Save button (Midnight text) / green text |
| `--marigold` / `--marigold-text` | `#FFC145` / `#8A5D00` | Fills / text |
| `--coral` / `--coral-text` | `#F78C6B` / `#B8492A` | Fills / text |
| `--cerulean` / `--cerulean-text` | `#118AB2` / `#0D6E8F` | Information and focus rings / links and text |
| `--raspberry` / `--raspberry-text` | `#EF476F` / `#C62A50` | Late, overdue and the Delete button / text, and the small "Late" pill |

Stage colors, following decision 4:

| Stage | Color for marks (charts, bars, dots) | Fill and text for a heading or a funnel band |
|---|---|---|
| New | Cerulean `#118AB2` | `#0D6E8F`, white text (5.8:1) |
| Qualified | Marigold `#FFC145` | Marigold, Midnight text (7.5:1) |
| Proposal | Coral `#F78C6B` | Coral, Midnight text (5.1:1) |
| Negotiation | `#05A57C`, Sea Green mixed toward Midnight | `#047A5B`, white text (5.3:1) |
| Won | Sea Green `#06D6A0` | Sea Green, Midnight text (6.4:1) |
| Lost | Slate `#5B7680` | Slate, white text (4.8:1) |

Stage and status badges are pills with a 15% tint of their color as the background and the text shade of that color as their text. In light mode the tint is mixed with white. Lead is Cerulean, Qualified is Marigold and Customer is Sea Green.

In the charts, the revenue line is the deeper Sea Green `#05A57C`, deals won are Sea Green and deals lost are Cerulean. The funnel uses each stage's color.

#### Dark mode colors

These tokens change in dark mode. The ratios are the lowest contrast each text color has on a black panel or on the page background.

| Token | Dark value | Use |
|---|---|---|
| `--bg` | `#04232E` | Page background, and the background of form fields |
| `--panel` | `#000000` | Panels, cards, tables and dialogs. They have no outline and no soft shadow, so the difference in color sets them apart from the page. |
| `--ink` | `#CDD8DB` Sea Mist | Body text and headings (11.2:1) |
| `--ink-muted` | `#8FA6AE` | Secondary text, and the text of the Lost badge (6.4:1) |
| `--sea-text` | `#5BF0C6` | Green text (11.4:1) |
| `--marigold-text` | `#FFD27A` | Marigold text (11.4:1) |
| `--coral-text` | `#FAA68C` | Coral text (8.4:1) |
| `--cerulean-text` | `#5BC0E0` | Links and Cerulean text (7.8:1) |
| `--raspberry-text` | `#FF8FA8` | Late and overdue text, and problems in a form (7.5:1) |
| `--line` | `#1A353F` | Divider lines |
| `--checkbox-line` | `#5B7680` | Checkbox outlines |

These stay the same in both modes:

- the brand colors as fills and chart marks, and every value in the stage colors table
- Midnight text on Sea Green, Marigold and Coral, including the Save button and the Accountable mark, and Midnight text in the count pills on the pipeline's column headings
- the navigation rail, apart from the toggle's icon
- the small "Late" pill and error messages, which are white on `#C62A50` (5.4:1)
- other short messages and chart tooltips, which have a Midnight background

The rest follows from these:

- **Tints** are mixed with black instead of white, at the same strengths. This covers the badges, the late and overdue cards, the key figures column and the activity icons. Text on them is still at least 6.5:1.
- **Hover tints and quiet buttons** are a faint Sea Mist, where light mode uses a faint Midnight.
- **Behind a dialog**, the page is covered in Midnight at 75%, so that the black dialog stands out from the black panels behind it.
- **A lifted card, a dialog or a short message** has a soft Sea Mist glow, because a dark shadow wouldn't show.
- **Won and Lost cards** on the pipeline are part-transparent black, so they stay quieter than the open deals.

#### Type

- **Body and headings:** Instrument Sans, in 14 px and 16 px, with 34 px page titles.
- **Numbers:** amounts, percentages and dates in tables are set in JetBrains Mono, with tabular figures. Numeric columns are aligned right. Dashboard figures are 30 px, and the first is 40 px.
- **Accent:** Instrument Serif is used sparingly: for the dashboard greeting, at 44 px (R-DASH-8); in italics at 19 px for the line under the pipeline's title; and for the empty-state messages.

#### Layout and components

- **Rail:** 96 px wide, Midnight, the full height of the window. It's a dark frame around the light pages on purpose, and it looks the same in dark mode, where it's slightly lighter than the page. At the top is the Accountable mark, a Sea Green rounded square. Below it are the five sections, each an icon over its full name in 10.5 px. The current section has a Sea Green tint behind it. At the bottom is the dark mode toggle, which stays in view while the page scrolls.
- **Pages:** the content area has a small uppercase line above the title (on a record page, the link back to the list) and the title or greeting itself. The dashboard, pipeline and record pages have their main actions on the right of the header. Panels are 18 px rounded with 24 px gaps between them.
- **Dark mode toggle:** a button at the bottom of the rail, the same size and style as a section: an icon over the words "Dark mode". The icon is a moon in light mode and a sun in dark mode. It never has the Sea Green tint, which means the current section. It's in the rail because the rail is on every page, and not every page has a header.
- **Record pages:** the details are in a 320 px panel on the left. On the right are the headline figures, the linked records and the timeline, whichever apply.
- **Dashboard:**
  - the greeting (R-DASH-8), with "Add deal" on the right
  - a hero panel: on the left, a 300 px column with a light Sea Green tint holding the four key figures; on the right, the revenue line chart across the rest of the width
  - a row of three panels: the sales funnel, with its figures beside the bands; deals won and lost; and open pipeline by stage. In a window of 1240 px or less, the funnel has a row to itself.
  - a row of two panels: follow-ups, as cards in two columns, and recent activity, as a list with a round icon for each type and the time on the right
- **Pipeline:**
  - The header has the title "Pipeline" with an italic Instrument Serif line under it ("Drag a card to move a deal on. Figures update as you drop it."). On the right are the open pipeline and its deal count, the expected revenue in the Sea Green text shade, and "Add deal".
  - Below it are the filter chips (R-PIPE-8).
  - The column headings join up as a row of chevrons, each filled with its stage's color (see the stage colors table). Each shows the stage name, a count pill and "{value} · {expected} expected".
  - The cards sit in six equal columns under the chevrons, with an "Add deal" button at the bottom of each column. When the window is too narrow for six columns of about 200 px, the board scrolls sideways.
  - A card being dragged tilts slightly and lifts with a stronger shadow. Where it will land is shown by a gap with a 4 px Cerulean line in it.
  - Totals change in place, with a short animation.
- Tables have rows 44 px tall, a hover tint and the Edit and Delete actions as icon buttons at the end of each row.
- Dialogs are 520 px wide. The button that confirms a delete is Raspberry with white bold text.
- Short messages, such as "Changes saved" or an error, appear in a corner for a few seconds.
- There are no gradient fills, except a single subtle area fill under the revenue line. Late cards have no outline. There are no one-sided borders, and no line under the page header.
- For people who ask their computer for reduced motion, animations are switched off.

#### Words

The text follows the brand's tone: plain business English, short labels, no jargon and no exclamation marks.

- **Buttons:** "Add deal", "Save", "Cancel", "Delete", "Log activity" and "Mark done".
- **Money:** always shown with its currency, such as `$48,500` (decision 11).
- **Dates in tables and on cards:** `12 Jan 2027`.
- **When something happened:** "2 hours ago", "Yesterday" or "3 days ago", and the date after a week. The exact date and time is shown on hover.
- **When a follow-up is due:** "Today", "Tomorrow" or the date. The date leaves out the year, as in `12 Jan`, when it's in the current year or less than 60 days away, before or after today. Otherwise it's `12 Jan 2027`. This applies on cards too.

### 3.6 Testing

- **Backend (pytest, `backend/tests/`)** covers:
  - each delete rule and its preview counts, including decision 5
  - the probability rules, including decision 7
  - moving cards, renumbering positions and the stage-change entries
  - late and expected revenue
  - checking that the main contact belongs to the organization
  - the dashboard figures, checked against a small fixture whose answers are known
  - the seed meeting R-SEED-1 to R-SEED-3
- **Frontend (Vitest and Testing Library, beside the code)** covers:
  - money and date formatting
  - the stage table
  - the board's moves and totals before the server answers
  - the shared table and the wording of the delete dialog
  - the form checks, and the contact picker narrowing to the organization's contacts
  - the greeting
  - dark mode: the default, the toggle, and remembering the choice
  - the contrast of the text tokens in both modes, on the page, on panels and on their tints, against decision 3
- **End to end (Playwright with the installed Chrome, `e2e/`)** covers each section as a salesperson would use it, that changes survive a refresh and a restart, that the fonts load with no internet, and that the dark mode toggle works and is remembered after a reload. Any error in the browser's console fails the test. Spec files run side by side against four copies of the app, each with its own database and ports, a fixed date and fresh sample data.

Passing tests is necessary, but it isn't enough. A change that people will see is also checked by using it in a real browser, looking at each affected screen in both modes and watching the console.

## 4. Decisions

These are the choices behind the requirements, with the reasons. They're still in force. The list starts at 2 because 1, and 13 to 15, were about building the MVP and are retired.

2. **Fonts are bundled.** The brand fonts come from Google Fonts, but the app must work with no internet connection. So they're bundled with the app using the `@fontsource` npm packages, and never loaded from fonts.googleapis.com.
3. **Text uses darker shades of the brand colors, and lighter ones in dark mode.** With white text, Cerulean `#118AB2` gives 3.96:1 and Raspberry `#EF476F` gives 3.62:1, both below the 4.5:1 that small text needs. As text on white, Sea Green gives 1.89:1, Marigold 1.62:1 and Coral 2.35:1. So the brand colors are used as they are for fills, chart marks and large type, and text uses the darker shades in [Color tokens](#color-tokens), which reach at least 4.7:1. Text on Sea Green, Marigold and Coral is Midnight. White text on Cerulean or Raspberry is bold and 14 px or larger, or the darker shade is used. Dark mode keeps the same 4.5:1 minimum for small text. There, Cerulean gives only 4.1:1 on the page background, and the darker shades would be too dark to read, so text uses the lighter shades in [Dark mode colors](#dark-mode-colors).
4. **Raspberry is kept for alerts, not stages.** There are six stages but five brand colors, and if Raspberry colored a stage, a late deal would look the same as a deal at that stage. So:
   - The four open stages use Cerulean (New), Marigold (Qualified), Coral (Proposal) and a deeper Sea Green (Negotiation).
   - Won uses Sea Green.
   - Lost uses a neutral slate, `#5B7680`.
   - Raspberry means late, overdue, a problem in a form or a delete.

   This bends the brand's rule about which color comes first.
5. **A deal never loses its history.** An activity can belong to a contact and a deal at once. Deleting the contact keeps such an activity on the deal and clears its contact. The same goes for deleting an organization, if the activity is on another organization's deal. An activity logged from a deal page stores only the deal, unless a contact is chosen too. It shows on the main contact's timeline because the timeline query includes it, not because it is copied.
6. **Stage changes are activities that can't be edited.** They're stored in the activities table with the type `stage_change`. They show in timelines and in recent activity, and can't be edited, deleted on their own or given a follow-up. They are deleted with their deal.
7. **A probability that was typed in wins.** If one save changes both the stage and the probability, the probability that was typed in is kept. If the stage changes and the probability was not touched, the deal takes the new stage's usual probability. The form sends the probability only when it was typed in, which is how the backend tells the two apart.
8. **Won and Lost are on the board, but not in its totals.** All six columns show. The board's totals count open deals only. The Won and Lost columns show their own count and value, so they are not mistaken for pipeline.
9. **Sample data is dated relative to today.** With fixed dates, the late deals, overdue follow-ups and the 12-month charts would go stale. So the seed builds every date as an offset from the day it runs, and a fixed random seed keeps everything else the same on every reset.
10. **"Today" is the user's.** All dates are calendar dates with no time zone, and "today" is the local date of the computer, worked out in the browser. Activity times (`occurred_at`) are stored as local date-times.
11. **How money is shown.** Amounts are shown in whole dollars, as `$48,500`, though cents are stored. Large figures of a million or more use a short form such as `$1.2M`. Tight places, such as the pipeline's column headings and the chart's axis, also use `$48.5k`. Shortened headline figures and column headings show the full amount on hover. The form field is labeled "Value (USD)".
12. **Sorting, searching and paging run in the browser.** Each list is loaded whole, and TanStack Table sorts, filters and pages it. At today's size, that's simpler and faster than doing it on the server. If the data grows past a few thousand rows, this should move to the API.

Numbers 13 to 15 are retired, so the list carries on from 16.

16. **Dark mode is the user's choice, kept in the browser.** The app doesn't follow the computer's own setting, so it looks the same as it always has until someone uses the toggle. The choice is about a screen, not about the business, so it's kept in the browser's local storage and not in the database. That also lets the page read it before it draws anything, which avoids a flash of light mode.
17. **Dark panels are black, and darker than the page.** Many dark designs make panels lighter than the page. The brand asks for black panels on `#04232E`, so Accountable does that. The two are close (1.3:1), so panels are told apart by their shape, spacing and contents too, and nothing depends on seeing the edge alone.
