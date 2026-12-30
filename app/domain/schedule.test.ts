import { expect, test } from "vitest";
import { formatDate, portlandToday, scheduleState } from "./schedule";

const january = { startDate: "2026-12-15", endDate: "2027-01-15" };

test("the day changes at midnight in Portland, in winter and summer", () => {
  expect(portlandToday(new Date("2027-01-16T07:59:00Z"))).toBe("2027-01-15");
  expect(portlandToday(new Date("2027-01-16T08:00:00Z"))).toBe("2027-01-16");
  expect(portlandToday(new Date("2027-07-02T06:59:00Z"))).toBe("2027-07-01");
  expect(portlandToday(new Date("2027-07-02T07:00:00Z"))).toBe("2027-07-02");
});

test("an entry is current from its first day to its last", () => {
  expect(scheduleState(january, "2026-12-14")).toBe("upcoming");
  expect(scheduleState(january, "2026-12-15")).toBe("current");
  expect(scheduleState(january, "2027-01-15")).toBe("current");
  expect(scheduleState(january, "2027-01-16")).toBe("past");
});

test("dates do not shift when formatted", () => {
  expect(formatDate("2027-01-20")).toBe("Jan 20, 2027");
});
