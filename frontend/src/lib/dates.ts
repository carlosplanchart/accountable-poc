import { differenceInCalendarDays, differenceInMinutes, format, isSameYear, parseISO } from "date-fns";

/** The user's own calendar date, which decides what is late or overdue (decision 10). */
export function todayIso(): string {
  return format(new Date(), "yyyy-MM-dd");
}

/** 12 Jan 2027 */
export function formatDate(iso: string): string {
  return format(parseISO(iso), "d MMM yyyy");
}

/** 12 Jan */
export function formatShortDate(iso: string): string {
  return format(parseISO(iso), "d MMM");
}

/** 12 Jan 2027, 14:05 */
export function formatDateTime(iso: string): string {
  return format(parseISO(iso), "d MMM yyyy, HH:mm");
}

/** When something happened: "2 hours ago", "Yesterday", "3 days ago", then the date. */
export function formatRelative(iso: string, now = new Date()): string {
  const then = parseISO(iso);
  const days = differenceInCalendarDays(now, then);
  if (days < 0) return formatDate(iso);
  if (days === 0) {
    const minutes = differenceInMinutes(now, then);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return plural(minutes, "minute") + " ago";
    return plural(Math.floor(minutes / 60), "hour") + " ago";
  }
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return isSameYear(then, now) ? formatShortDate(iso) : formatDate(iso);
}

/** When a follow-up is due: "Today", "Tomorrow", or the date. */
export function formatDue(iso: string, now = new Date()): string {
  const days = differenceInCalendarDays(parseISO(iso), now);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return isSameYear(parseISO(iso), now) || Math.abs(days) < 60 ? formatShortDate(iso) : formatDate(iso);
}

/** "1 deal", "3 deals" */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
