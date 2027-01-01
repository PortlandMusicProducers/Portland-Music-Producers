// Works out where everything goes on the challenge calendar, using only dates and titles.
// No React and no screen sizes: widths are in days, and type scales with the width of a day,
// so one answer holds at every screen size.
import type { CalendarChallenge, DateString } from "../domain/types";
import type { Look } from "./looks";

/** A run of days drawn as one horizontal line: a month on wide screens, half of one on phones. */
export type Strip = { from: DateString; to: DateString; days: number };

export type Segment = {
  challenge: CalendarChallenge;
  /** First day, counted from the start of the strip, and number of days. */
  start: number;
  span: number;
  /** Top edge and height, in rows. */
  row: number;
  rows: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
  /** Short blocks can't hold their own title, so it sits next to them. */
  label: "inside" | "after" | "before";
  /** Width of a label outside the block, in days. */
  labelDays: number;
  lines: string[];
  /** Title size, relative to the strip's type size. */
  scale: number;
  /** How many shapes fill the space after the title. */
  shapes: number;
};

/** Height of a row, in multiples of the strip's type size. */
export const rowHeight = 1.25;

const dayMs = 86_400_000;
const time = (date: DateString) => Date.parse(`${date}T00:00:00Z`);

/** Whole days from one date to another. Counted in UTC, so clock changes can't shift it. */
export const daysBetween = (from: DateString, to: DateString) => Math.round((time(to) - time(from)) / dayMs);
export const addDays = (date: DateString, days: number): DateString => new Date(time(date) + days * dayMs).toISOString().slice(0, 10);
export const duration = ({ startDate, endDate }: CalendarChallenge) => daysBetween(startDate, endDate) + 1;
/** 0 for Monday to 6 for Sunday. */
export const weekday = (date: DateString) => (new Date(time(date)).getUTCDay() + 6) % 7;

const strip = (from: DateString, to: DateString): Strip => ({ from, to, days: daysBetween(from, to) + 1 });

/** The whole month, and the same month split after the 15th. Month is 1 to 12. */
export function monthStrips(year: number, month: number): { whole: Strip; halves: Strip[] } {
  const start = `${year}-${String(month).padStart(2, "0")}`;
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  return { whole: strip(`${start}-01`, end), halves: [strip(`${start}-01`, `${start}-15`), strip(`${start}-16`, end)] };
}

/** The weeks of a month, Monday to Sunday. The first and last only hold the days in that month. */
export function monthWeeks(year: number, month: number): Strip[] {
  const { from, to } = monthStrips(year, month).whole;
  const weeks: Strip[] = [];
  for (let day = from; day <= to; ) {
    const sunday = addDays(day, 6 - weekday(day));
    weeks.push(strip(day, sunday < to ? sunday : to));
    day = addDays(sunday, 1);
  }
  return weeks;
}

/** Longer challenges get taller blocks. */
function blockRows(days: number): number {
  if (days <= 2) return 2;
  return days <= 10 ? 3 : 4;
}

/** Average letter width at each font stretch, in multiples of type size. Rounded up to be safe. */
const letterWidth = { 68: 0.47, 100: 0.61, 122: 0.74 };

/** Splits a title into two lines of the most even length. */
function inTwo(title: string): string[] {
  const words = title.split(" ");
  const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return options.sort((a, b) => longest(a) - longest(b))[0] ?? [title];
}

const padding = 1.4;
/** Width of "Example", and of "On now, Example", under a very short title. */
const tagWidth = 4;
const longTagWidth = 6.6;

/** The largest title that fits a space, on one line or two. Sizes are in multiples of type size. */
function fitTitle(title: string, letter: number, width: number, height: number) {
  const fits = [[title], inTwo(title)].map((lines) => ({
    lines,
    scale: Math.min((height / lines.length) * 0.98, width / (Math.max(...lines.map((line) => line.length)) * letter)),
  }));
  return fits.reduce((best, fit) => (fit.scale > best.scale ? fit : best));
}

/**
 * Places every challenge that touches the strip. Overlapping ones go on different rows.
 * `typeSize` is the strip's type size as a fraction of the width of a day, and `rowsFor`
 * gives a block's height from the challenge's length in days.
 */
export function layoutStrip(
  challenges: CalendarChallenge[],
  looks: Map<string, Look>,
  { from, to, days }: Strip,
  typeSize: number,
  rowsFor: (days: number) => number = blockRows,
): { segments: Segment[]; rows: number } {
  const taken: { left: number; right: number; top: number; bottom: number }[] = [];
  const segments = challenges
    .filter(({ startDate, endDate }) => startDate <= to && endDate >= from)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.endDate.localeCompare(a.endDate))
    .map((challenge): Segment => {
      const start = Math.max(0, daysBetween(from, challenge.startDate));
      const span = Math.min(days, daysBetween(from, challenge.endDate) + 1) - start;
      let rows = rowsFor(duration(challenge));
      const letter = letterWidth[looks.get(challenge.slug)?.stretch ?? 100];

      // Inside the block, with room for at least one shape if the title stays a good size.
      const width = span / typeSize - padding;
      const height = rows * rowHeight - (rows > 2 ? 2 : 0.7);
      const shape = rows * rowHeight;
      const roomy = fitTitle(challenge.title, letter, width - shape, height);
      const fit = roomy.scale >= 1 ? roomy : fitTitle(challenge.title, letter, width, height);
      const inside = fit.scale >= 0.9;
      const titleWidth = Math.max(...fit.lines.map((line) => line.length)) * letter * fit.scale;

      // Otherwise beside it: to the right, or to the left near the end of the strip.
      const beside = (lines: string[]) => (Math.max(tagWidth, ...lines.map((line) => line.length * letter)) + padding) * typeSize;
      let lines = [challenge.title];
      const room = Math.max(days - start - span, start);
      if (beside(lines) > room) lines = inTwo(challenge.title);
      // Two lines need another row to leave space for the tag.
      if (!inside && lines.length > 1) rows = Math.max(rows, 3);
      const needed = beside(lines);
      const labelDays = inside ? 0 : Math.max(needed, Math.min(room, (longTagWidth + padding) * typeSize));
      const after = start + span + labelDays <= days || days - start - span >= start;
      const label = inside ? "inside" : after ? "after" : "before";

      const left = label === "before" ? start - labelDays : start;
      const right = start + span + (label === "after" ? labelDays : 0);
      let row = 0;
      for (;;) {
        const hit = taken.filter((t) => t.left < right && t.right > left && t.top < row + rows && t.bottom > row);
        if (hit.length === 0) break;
        row = Math.min(...hit.map((t) => t.bottom).filter((bottom) => bottom > row));
      }
      taken.push({ left, right, top: row, bottom: row + rows });

      return {
        challenge, start, span, row, rows, label, labelDays,
        continuesBefore: challenge.startDate < from,
        continuesAfter: challenge.endDate > to,
        lines: inside ? fit.lines : lines,
        scale: inside ? fit.scale : 1,
        shapes: inside ? Math.max(0, Math.floor((width - titleWidth) / shape)) : 1,
      };
    });
  return { segments, rows: Math.max(0, ...taken.map(({ bottom }) => bottom)) };
}
