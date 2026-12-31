import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { currentMode, setMode } from "./mode";

const page = new DOMParser().parseFromString(readFileSync("index.html", "utf8"), "text/html");
const startScript = page.querySelector("script:not([src])")!.textContent;

/** Opens the page again: only what's in storage is left, and the script in index.html runs. */
function reload() {
  delete document.documentElement.dataset.mode;
  new Function(startScript)();
}

const refuse = () => {
  throw new DOMException("Storage is off", "SecurityError");
};

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.mode;
});

describe("the mode", () => {
  it("is light by default", () => {
    reload();
    expect(currentMode()).toBe("light");
  });

  it("is light when the stored value is unknown", () => {
    setMode("dark");
    localStorage.setItem(localStorage.key(0)!, "sepia");
    reload();
    expect(currentMode()).toBe("light");
  });

  it.each(["dark", "light"] as const)("applies %s, and remembers it", (mode) => {
    setMode(mode === "dark" ? "light" : "dark");
    setMode(mode);
    expect(currentMode()).toBe(mode);
    reload();
    expect(currentMode()).toBe(mode);
  });

  it("still switches when the browser refuses storage", () => {
    vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
    reload();
    expect(currentMode()).toBe("light");
    setMode("dark");
    expect(currentMode()).toBe("dark");
    reload();
    expect(currentMode()).toBe("light");
  });
});
