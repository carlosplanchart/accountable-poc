# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle and slightly darker secondary text (see Decisions).
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- **Toggle:** at the bottom of the navigation rail, because the rail is on every page and not every page has a header. Page headers stay as they are.
- **Panels:** in dark mode, panels and cards are pure black `#000000` on the `#04232E` page background, as the brand skill says.
- **Navigation rail:** stays Midnight `#073B4C` in both modes.
- **Secondary text in light mode:** goes from `#5B7680` to `#536C76`, along with the text of the Lost badge. The old gray falls below the 4.5:1 minimum on the page background (4.36:1) and on tints (4.0:1).
- **After the screenshots:** look at whether black panels stand out enough from the dark page (1.3:1), and adjust then if they don't.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
