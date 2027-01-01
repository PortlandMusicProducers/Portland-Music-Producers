import type { CSSProperties } from "react";
import type { CalendarChallenge, DateString } from "../domain/types";
import { addDays, layoutStrip, rowHeight, weekday, type Strip } from "./layout";
import type { Look } from "./looks";
import { Block } from "./TimeStrip";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Props = {
  weeks: Strip[];
  typeSize: number;
  rowsFor: (days: number) => number;
  challenges: CalendarChallenge[];
  looks: Map<string, Look>;
  today: DateString;
  onOpen: (slug: string) => void;
};

/** One month as a calendar page. Each week is laid out like a seven-day timeline. */
export function MonthGrid({ weeks, typeSize, rowsFor, challenges, looks, today, onOpen }: Props) {
  return (
    <div className="month-grid">
      <div className="grid-names" aria-hidden="true">{dayNames.map((name) => <span key={name}>{name}</span>)}</div>
      {weeks.map((week) => {
        const { segments, rows } = layoutStrip(challenges, looks, week, typeSize, rowsFor);
        const offset = weekday(week.from);
        const percent = (days: number) => `${(days / 7) * 100}%`;
        return (
          <div key={week.from} className="week" style={{ "--type": typeSize, "--rows": rows, "--row": `${rowHeight}em` } as CSSProperties}>
            {/* The dates are in every block's name, so the grid is only for looking at. */}
            <div className="week-days" aria-hidden="true">
              {dayNames.map((name, i) => {
                const inMonth = i >= offset && i < offset + week.days;
                const date = addDays(week.from, i - offset);
                return (
                  <div key={name} data-empty={!inMonth || undefined} data-weekend={(inMonth && i > 4) || undefined} data-today={(inMonth && date === today) || undefined}>
                    {inMonth && Number(date.slice(8))}
                    {inMonth && date === today && <small>Today</small>}
                  </div>
                );
              })}
            </div>
            <ul className="strip-blocks" style={{ marginLeft: percent(offset), width: percent(week.days) }}>
              {segments.map((segment) => (
                <li key={segment.challenge.slug}>
                  <Block segment={segment} days={week.days} look={looks.get(segment.challenge.slug)!} today={today} onOpen={onOpen} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
