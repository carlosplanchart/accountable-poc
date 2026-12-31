# Plan: dark mode

Builds `intent.md` as `docs/spec.md` describes it (sections 2.13 and 3.5). Frontend only: no backend change and no new dependency.

The mode is an attribute on the page, `<html data-mode="dark">`. `tokens.css` gives the tokens their dark values under it, and components only use tokens.

## Files that change

New:

- `frontend/src/lib/mode.ts`: reads the current mode, and sets and stores a new one. It still works if the browser refuses storage.
- `frontend/src/components/ModeToggle.tsx`: the button, with a moon or sun icon from lucide-react.
- `frontend/src/lib/mode.test.ts`, `frontend/src/components/ModeToggle.test.tsx`, `frontend/src/styles/tokens.test.ts` and `e2e/dark-mode.spec.ts`.
- Four screenshots in `docs/changes/dark-mode/`: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`.

Changed:

- `frontend/src/styles/tokens.css`: the dark values, the darker light mode gray, and new tokens for the colors now written into components:
  - fixed Midnight, for text on bright fills and for the background of messages and tooltips
  - the color that tints are mixed with, white or black
  - the "Late" pill and error message fill, separate from Raspberry text
  - late cards, quiet cards, hover tints, the dialog backdrop, focused fields and checkboxes
- `frontend/index.html`: a few lines of script that set the remembered mode before anything is drawn.
- `frontend/src/components/Rail.tsx` and `Rail.module.css`: the toggle at the bottom, and fixed Midnight for the "A" mark.
- `frontend/src/styles/global.css`: buttons and hover tints.
- Colors replaced by tokens in `Badge`, `DataTable`, `Details`, `FormDialog`, `Toast`, `Timeline`, `Dashboard` and `Board` (`.module.css`), and in `StageBadge.tsx`, `ActivityIcon.tsx` and `RevenueChart.tsx`.
- `docs/spec.md`: dark values it doesn't give yet, for divider lines and checkbox outlines. `docs/STATUS.md`: this change.

## Order of work

**Phase 1: Tokens, with no visible change**

1. Take reference screenshots of light mode, outside the repo: every section, a record page, a form, a delete dialog and a message.
2. Move every color written into a component to a token with the same value.
3. Take the screenshots again. They must match exactly before going on.

**Phase 2: Dark values**

1. Add the dark values, including `color-scheme` for scrollbars and date pickers.
2. Change the light mode gray to `#536C76`, for secondary text and the Lost badge.
3. Write the contrast test.

**Phase 3: Toggle and memory**

1. Add `mode.ts`, the script in `index.html`, and the toggle in the rail, each with its unit tests.
2. Write the end-to-end tests.

**Phase 4: Look at it**

1. Go through every screen in both modes in a real browser, at 1440 px and 1024 px, watching the console.
2. Save the four screenshots, using a test copy of the app with sample data, not the user's own data.
3. **Stop for the user** to judge whether black panels stand out enough from the page (1.3:1), and adjust if not.

**Phase 5: Finish**

1. Update `docs/spec.md` with anything that changed, and `docs/STATUS.md`.
2. Run `npm run check`.

## Risks

- **Light mode changes by accident.** Phase 1 is kept separate, so any difference in its screenshots is a mistake. After it, only the gray text and the toggle may differ.
- **Text that takes its color from the page.** The Save button, the "A" mark, three of the stage headings and the count pills use `--ink`, which turns pale in dark mode. They move to fixed Midnight in Phase 1.
- **One token, two jobs.** `--raspberry-text` is also the fill behind white text, and `--ink` is also the background of messages and tooltips. Each job gets its own token.
- **Effects that vanish on black.** Plain buttons darken on hover, and shadows are dark. Hover needs a lighter tint, and lifted things need the glow in the spec.
- **A flash of light mode.** The app's own code loads too late to prevent it, so the script in `index.html` has to run first. The storage key is then in two places, and the reload test fails if they drift apart.
- **Black panels may look flat.** This is the brand's choice, and is settled at the stop in Phase 4.

## Proof

**Unit tests (Vitest)**

- `mode.test.ts`: light is the default; an unknown stored value counts as light; a choice is applied and stored; nothing breaks if storage is refused.
- `ModeToggle.test.tsx`: it's called "Dark mode", says whether it's on, and switches with a click and with the keyboard.
- `tokens.test.ts`: in both modes, text reaches 4.5:1 on the page, on panels and on its tints, and so does the text on stage fills, the "Late" pill and messages. The white bold text on the Delete button is left out, as decision 3 allows it.

**End-to-end tests (Playwright, `dark-mode.spec.ts`)**

- The app opens in light mode, even when the computer is set to dark.
- The toggle turns the app dark, and it's still dark after a reload and in every section. Switching back is remembered too.
- The toggle is there on a record page and on an address that doesn't exist.
- Switching keeps what's on the page, such as a search.
- With dark remembered, the page is dark before the app's code has loaded.
- In dark mode, a form, a delete dialog, a message and a chart tooltip have their dark colors.

**Checks by hand**

- The Phase 1 screenshots match exactly.
- A search finds no color values left outside `tokens.css`, apart from the icon in `index.html`.
- The four screenshots are saved and the user has seen them.
- `npm run check` passes, with every existing test still in place.
