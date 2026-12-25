# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before you call a piece of work finished. It runs every test and fails if any fail: the frontend unit tests (Vitest, after a type check), the backend unit tests (pytest) and the end-to-end tests (Playwright). Fix failures; don't skip or delete tests to make it pass.

To run one suite: `npm run test:unit`, `npm run test:api` or `npm run test:e2e`.
