import { format, parse } from "date-fns";

const read = (month: string) => parse(month, "yyyy-MM", new Date(2000, 0, 1));

/** "2026-12" as "December", "Dec", or "December 2026" */
export const monthName = (month: string) => format(read(month), "MMMM");
export const monthShort = (month: string) => format(read(month), "MMM");
export const monthFull = (month: string) => format(read(month), "MMMM yyyy");
