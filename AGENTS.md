# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today, and is the authority on how it behaves
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: coding standards
- `docs/REVIEW.md`: the review policy
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` (what the change is for) and `plan.md` (how it's built)

Read only the current change's folder, the one named after the current git branch. The others are records of finished changes, and may no longer match the product.

When a change alters the product, update `docs/spec.md` in the same change

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before you call a piece of work finished. It runs every test and fails if any fail: the frontend unit tests (Vitest, after a type check), the backend unit tests (pytest) and the end-to-end tests (Playwright). Fix failures; don't skip or delete tests to make it pass.

To run one suite: `npm run test:unit`, `npm run test:api` or `npm run test:e2e`.
