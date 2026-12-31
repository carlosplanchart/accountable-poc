export type Mode = "light" | "dark";

/** The script in index.html reads this key too, before the app has loaded. */
const STORAGE_KEY = "accountable-mode";

/** The mode the page is in. index.html has already applied the remembered one. */
export const currentMode = (): Mode => (document.documentElement.dataset.mode === "dark" ? "dark" : "light");

/** Switches the whole page, and remembers the choice for next time. */
export function setMode(mode: Mode) {
  document.documentElement.dataset.mode = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // The browser refuses storage, so the choice lasts until the page is reloaded.
  }
}
