import type { Challenge, CommunityEvent, DateString } from "./types";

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

export function scheduleState(dates: { startDate: DateString; endDate: DateString }, today: DateString): ScheduleState {
  if (dates.endDate < today) return "past";
  return dates.startDate > today ? "upcoming" : "current";
}

export function challengeState(challenge: Challenge, today: DateString): ScheduleState {
  const { completed, startDate, endDate } = challenge;
  if (completed || !startDate || !endDate) return "past";
  return scheduleState({ startDate, endDate }, today);
}

/** Events that aren't over, soonest first. */
export function upcomingEvents<T extends CommunityEvent>(events: T[], today: DateString): T[] {
  return events
    .filter((event) => event.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
}

/** The event to put on the marquee: the next featured one, or else simply the next one. */
export function headlineEvent<T extends CommunityEvent>(events: T[], today: DateString): T | undefined {
  const upcoming = upcomingEvents(events, today);
  return upcoming.find((event) => event.featured) ?? upcoming[0];
}

/** Dated challenges first, newest first, then older undated ones in their recorded order. */
export function byNewestChallenge(a: Challenge, b: Challenge): number {
  if (a.startDate || b.startDate) return (b.startDate ?? "").localeCompare(a.startDate ?? "");
  return a.order - b.order;
}

export function formatDate(date: DateString, options?: Intl.DateTimeFormatOptions): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    ...(options ?? { weekday: "long", month: "long", day: "numeric" }),
  });
}
