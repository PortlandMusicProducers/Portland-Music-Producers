import { expect, test } from "vitest";
import type { CalendarChallenge } from "../domain/types";
import { daysBetween, duration, layoutStrip, monthStrips, monthWeeks, weekday } from "./layout";
import { chooseLooks } from "./looks";

const challenge = (slug: string, startDate: string, endDate = startDate, title = "Short Title"): CalendarChallenge =>
  ({ slug, title, prompt: "x", startDate, endDate, example: true });
const place = (list: CalendarChallenge[], month: number, typeSize = 0.5) =>
  layoutStrip(list, chooseLooks(list.map(({ slug }) => slug)), monthStrips(2027, month).whole, typeSize);

test("months have the right days, split after the 15th", () => {
  expect(monthStrips(2027, 2).whole).toEqual({ from: "2027-02-01", to: "2027-02-28", days: 28 });
  expect(monthStrips(2028, 2).whole.days).toBe(29);
  expect(monthStrips(2027, 12).halves.map(({ days }) => days)).toEqual([15, 16]);
  expect(weekday("2027-01-04")).toBe(0);
  expect(weekday("2027-01-03")).toBe(6);
});

test("weeks run Monday to Sunday and cover the month once", () => {
  expect(monthWeeks(2027, 1).map(({ days }) => days)).toEqual([3, 7, 7, 7, 7]);
  expect(monthWeeks(2027, 2)).toHaveLength(4);
  for (let month = 1; month <= 12; month++) {
    const weeks = monthWeeks(2027, month);
    expect(weeks.reduce((sum, { days }) => sum + days, 0)).toBe(monthStrips(2027, month).whole.days);
    weeks.slice(1).forEach(({ from }) => expect(weekday(from)).toBe(0));
  }
});

test("clock changes don't add or lose a day", () => {
  expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
  expect(duration(challenge("a", "2027-10-31", "2027-11-08"))).toBe(9);
});

test("position and width come from the dates, counting the last day", () => {
  const [day, week] = place([challenge("day", "2027-01-01"), challenge("week", "2027-01-04", "2027-01-10")], 1).segments;
  expect(day).toMatchObject({ start: 0, span: 1, continuesBefore: false, continuesAfter: false });
  expect(week).toMatchObject({ start: 3, span: 7, label: "inside" });
});

test("a challenge across months gets a piece in each", () => {
  const list = [challenge("long", "2027-01-20", "2027-03-02")];
  expect(place(list, 1).segments[0]).toMatchObject({ start: 19, span: 12, continuesBefore: false, continuesAfter: true });
  expect(place(list, 2).segments[0]).toMatchObject({ start: 0, span: 28, continuesBefore: true, continuesAfter: true });
  expect(place(list, 3).segments[0]).toMatchObject({ start: 0, span: 2, continuesBefore: true, continuesAfter: false });
  expect(place(list, 4)).toEqual({ segments: [], rows: 0 });
});

test("nothing ever covers anything else, including titles beside short blocks", () => {
  const list = Array.from({ length: 40 }, (_, i) => {
    const day = String(1 + ((i * 7) % 28)).padStart(2, "0");
    return challenge(`c${i}`, `2027-05-${day}`, i % 3 ? `2027-05-${day}` : "2027-05-30", "A Fairly Long Challenge Name");
  });
  const boxes = place(list, 5).segments.map((s) => ({
    left: s.start - (s.label === "before" ? s.labelDays : 0),
    right: s.start + s.span + (s.label === "after" ? s.labelDays : 0),
    top: s.row,
    bottom: s.row + s.rows,
  }));
  expect(boxes).toHaveLength(40);
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
    expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).toBe(false);
  }));
});

test("titles beside blocks stay on the strip", () => {
  const { segments } = place([challenge("first", "2027-12-01"), challenge("last", "2027-12-31")], 12);
  expect(segments.map(({ label }) => label)).toEqual(["after", "before"]);
});

test("looks are repeatable, and close neighbors differ", () => {
  const slugs = Array.from({ length: 30 }, (_, i) => `challenge-${i}`);
  const looks = [...chooseLooks(slugs).values()];
  expect([...chooseLooks(slugs).values()]).toEqual(looks);
  looks.slice(1).forEach((look, i) => {
    expect(look.color).not.toBe(looks[i]!.color);
    expect(look.shape).not.toBe(looks[i]!.shape);
    expect(look.accent).not.toBe(look.color);
  });
});
