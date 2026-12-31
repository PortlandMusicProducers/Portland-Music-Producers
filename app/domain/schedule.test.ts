import { expect, test } from "vitest";
import { byNewestChallenge, challengeState, formatDate, headlineEvent, portlandToday, scheduleState, upcomingEvents } from "./schedule";
import type { Challenge, CommunityEvent } from "./types";

const event = (slug: string, startDate: string, featured = false): CommunityEvent => ({
  slug, title: slug, startDate, endDate: startDate, rsvp: "https://example.com", featured,
});
const challenge = (extra: Partial<Challenge>): Challenge => ({
  slug: "x", title: "x", prompt: "x", order: 1, completed: false, ...extra,
});
const january = { startDate: "2026-12-15", endDate: "2027-01-15" };

test("the day changes at midnight in Portland, in winter and summer", () => {
  expect(portlandToday(new Date("2027-01-16T07:59:00Z"))).toBe("2027-01-15");
  expect(portlandToday(new Date("2027-01-16T08:00:00Z"))).toBe("2027-01-16");
  expect(portlandToday(new Date("2027-07-02T06:59:00Z"))).toBe("2027-07-01");
  expect(portlandToday(new Date("2027-07-02T07:00:00Z"))).toBe("2027-07-02");
});

test("something is current from its first day to its last", () => {
  expect(scheduleState(january, "2026-12-14")).toBe("upcoming");
  expect(scheduleState(january, "2026-12-15")).toBe("current");
  expect(scheduleState(january, "2027-01-15")).toBe("current");
  expect(scheduleState(january, "2027-01-16")).toBe("past");
});

test("completed challenges are always past", () => {
  expect(challengeState(challenge({ completed: true }), "2027-01-01")).toBe("past");
  expect(challengeState(challenge(january), "2027-01-01")).toBe("current");
});

test("the headline prefers a featured event and moves on once it is over", () => {
  const events = [event("weekly", "2027-01-06"), event("studio", "2027-01-16", true), event("later", "2027-01-20")];
  expect(headlineEvent(events, "2027-01-01")?.slug).toBe("studio");
  expect(headlineEvent(events, "2027-01-16")?.slug).toBe("studio");
  expect(headlineEvent(events, "2027-01-17")?.slug).toBe("later");
  expect(headlineEvent(events, "2027-01-21")).toBeUndefined();
  expect(upcomingEvents(events, "2027-01-07").map((e) => e.slug)).toEqual(["studio", "later"]);
});

test("dated challenges come before older undated ones", () => {
  const list = [challenge({ slug: "b", order: 2 }), challenge({ slug: "a" }), challenge({ slug: "new", ...january })];
  expect(list.sort(byNewestChallenge).map((c) => c.slug)).toEqual(["new", "a", "b"]);
});

test("dates do not shift when formatted", () => {
  expect(formatDate("2027-01-16")).toBe("Saturday, January 16");
});
