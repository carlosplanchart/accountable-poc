import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import { currentMode, setMode } from "../lib/mode";
import { ModeToggle } from "./ModeToggle";

const toggle = () => screen.getByRole("button", { name: "Dark mode" });

beforeEach(() => setMode("light"));

it("says whether dark mode is on, and switches with a click", async () => {
  render(<ModeToggle />);
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(toggle());
  expect(toggle()).toHaveAttribute("aria-pressed", "true");
  expect(currentMode()).toBe("dark");
  await userEvent.click(toggle());
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
  expect(currentMode()).toBe("light");
});

it.each(["{Enter}", " "])("switches with the keyboard (%j)", async (key) => {
  render(<ModeToggle />);
  await userEvent.tab();
  expect(toggle()).toHaveFocus();
  await userEvent.keyboard(key);
  expect(currentMode()).toBe("dark");
});

it("starts as on when the page is already dark", () => {
  setMode("dark");
  render(<ModeToggle />);
  expect(toggle()).toHaveAttribute("aria-pressed", "true");
});
