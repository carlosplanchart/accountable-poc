import { expect, test, vi } from "vitest";
import { formatDate, formatDateTime, formatDue, formatRelative, plural, todayIso } from "./dates";

const now = new Date(2026, 11, 23, 14, 0);

test("dates are written out", () => {
  expect(formatDate("2027-01-12")).toBe("12 Jan 2027");
  expect(formatDateTime("2027-01-12T09:05:00")).toBe("12 Jan 2027, 09:05");
});

test("today is the local date, up to midnight", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 23, 23, 59) });
  expect(todayIso()).toBe("2026-12-23");
  vi.setSystemTime(new Date(2026, 11, 24, 0, 1));
  expect(todayIso()).toBe("2026-12-24");
});

test.each([
  ["2026-12-23T14:00:00", "Just now"],
  ["2026-12-23T16:00:00", "Just now"],
  ["2026-12-23T13:59:00", "1 minute ago"],
  ["2026-12-23T12:00:00", "2 hours ago"],
  ["2026-12-23T00:01:00", "13 hours ago"],
  ["2026-12-22T23:59:00", "Yesterday"],
  ["2026-12-20T18:00:00", "3 days ago"],
  ["2026-12-17T10:00:00", "6 days ago"],
  ["2026-12-16T10:00:00", "16 Dec"],
  ["2025-12-16T10:00:00", "16 Dec 2025"],
  ["2026-12-24T10:00:00", "24 Dec 2026"],
])("%s was %s", (iso, text) => expect(formatRelative(iso, now)).toBe(text));

test.each([
  ["2026-12-22", "22 Dec"], // overdue
  ["2026-12-23", "Today"],
  ["2026-12-24", "Tomorrow"],
  ["2027-01-06", "6 Jan"], // 14 days ahead, the last upcoming day
  ["2027-06-01", "1 Jun 2027"],
])("a follow-up on %s is due %s", (iso, text) => expect(formatDue(iso, now)).toBe(text));

test("plurals", () => {
  expect(plural(1, "deal")).toBe("1 deal");
  expect(plural(0, "deal")).toBe("0 deals");
  expect(plural(2, "activity", "activities")).toBe("2 activities");
});
