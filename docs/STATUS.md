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

- **2026-12-23: Spec written.** `docs/spec.md` sets out the MVP's requirements and design, following the `brand` skill (`.claude/skills/brand/SKILL.md`). It lists 14 concerns at the top, each with a proposed answer.

## Next

- Review the concerns at the top of `docs/spec.md`, especially 4 (stage colors) and 5 (activities linked to both a contact and a deal).
- Install `uv`. Python 3.12 is needed, and only 3.10 is on this machine.
- Build the MVP following `docs/spec.md`, using `docs/TECH_STACK.md` and the `brand` skill.

## How to run

The app hasn't been built yet. Once it is, these commands will work (see `docs/TECH_STACK.md`):

- `npm run dev` starts the app
- `npm test` runs all the tests
- `npm run seed` resets the data to the sample data
