import type { DateString, ScheduledEntry } from "./types";

export type ScheduleState = "current" | "upcoming" | "past";

/** Today's date in Portland, whatever time zone the visitor or build server is in. */
export function portlandToday(now = new Date()): DateString {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function scheduleState(entry: Pick<ScheduledEntry, "startDate" | "endDate">, today: DateString): ScheduleState {
  if (entry.endDate < today) return "past";
  return entry.startDate > today ? "upcoming" : "current";
}

export function byStartDate(a: ScheduledEntry, b: ScheduledEntry): number {
  return a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title);
}

export function formatDate(date: DateString): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
