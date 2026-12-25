import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Greeting } from "./Greeting";

test.each([
  [0, "Good morning."],
  [11, "Good morning."],
  [12, "Good afternoon."],
  [17, "Good afternoon."],
  [18, "Good evening."],
  [23, "Good evening."],
])("at %i o'clock: %s", (hour, words) => {
  vi.useFakeTimers({ now: new Date(2026, 11, 23, hour, 59) });
  render(<Greeting greeting={{ text: "3 deals are running late.", highlight: "3 deals" }} />);
  expect(screen.getByRole("heading")).toHaveTextContent(`${words} 3 deals are running late.`);
  expect(screen.getByText("Wednesday, 23 December 2026")).toBeInTheDocument();
  expect(screen.getByText("3 deals").tagName).toBe("EM");
});
