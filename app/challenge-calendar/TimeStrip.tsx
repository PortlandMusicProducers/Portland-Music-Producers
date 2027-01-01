import type { CSSProperties } from "react";
import { Shape } from "../composition/Shape";
import { formatDate, scheduleState } from "../domain/schedule";
import type { CalendarChallenge, DateString } from "../domain/types";
import { addDays, daysBetween, layoutStrip, rowHeight, weekday, type Segment, type Strip } from "./layout";
import type { Look } from "./looks";

type Props = {
  strip: Strip;
  typeSize: number;
  challenges: CalendarChallenge[];
  looks: Map<string, Look>;
  today: DateString;
  onOpen: (slug: string) => void;
};

/** One line of time: numbered days, with a block for each challenge. */
export function TimeStrip({ strip, typeSize, challenges, looks, today, onOpen }: Props) {
  const { segments, rows } = layoutStrip(challenges, looks, strip, typeSize);
  const todayIndex = today >= strip.from && today <= strip.to ? daysBetween(strip.from, today) : undefined;
  const size = { "--days": strip.days, "--type": typeSize, "--rows": Math.max(rows, 3), "--row": `${rowHeight}em` };

  return (
    <div className="strip-frame">
      <div className="strip" style={size as CSSProperties}>
        {/* The dates are in every block's name, so the grid is only for looking at. */}
        <div className="strip-days" aria-hidden="true">
          {Array.from({ length: strip.days }, (_, i) => {
            const day = weekday(addDays(strip.from, i));
            return (
              <div key={i} data-week={day === 0 || undefined} data-weekend={day > 4 || undefined} data-today={i === todayIndex || undefined}>
                <span>{"MTWTFSS"[day]}</span><b>{Number(addDays(strip.from, i).slice(8))}</b>
              </div>
            );
          })}
        </div>
        <ul className="strip-blocks">
          {segments.map((segment) => (
            <li key={segment.challenge.slug}>
              <Block segment={segment} days={strip.days} look={looks.get(segment.challenge.slug)!} today={today} onOpen={onOpen} />
            </li>
          ))}
        </ul>
        {todayIndex !== undefined && <i className="playhead" style={{ left: `${((todayIndex + 0.5) / strip.days) * 100}%` }} />}
      </div>
    </div>
  );
}

export function Block({ segment, days, look, today, onOpen }: { segment: Segment; days: number; look: Look; today: DateString; onOpen: Props["onOpen"] }) {
  const { challenge, start, span, label, labelDays, lines } = segment;
  const state = scheduleState(challenge, today);
  const short = (date: DateString) => formatDate(date, { month: "long", day: "numeric" });
  const dates = challenge.startDate === challenge.endDate ? short(challenge.startDate) : `${short(challenge.startDate)} to ${short(challenge.endDate)}`;
  const tag = [state === "current" && "On now", challenge.example && "Example"].filter(Boolean).join(", ");
  const width = span + labelDays;
  const percent = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <button
      type="button"
      className="block"
      aria-label={[challenge.title, dates, tag].filter(Boolean).join(", ")}
      aria-haspopup="dialog"
      onClick={() => onOpen(challenge.slug)}
      data-label={label}
      data-state={state}
      data-example={challenge.example || undefined}
      data-from-before={segment.continuesBefore || undefined}
      data-goes-on={segment.continuesAfter || undefined}
      style={{
        left: percent(start - (label === "before" ? labelDays : 0), days),
        width: percent(width, days),
        "--top": segment.row,
        "--height": segment.rows,
        "--color": `var(--${look.color})`,
        "--on-color": look.color === "blue" ? "var(--paper)" : "var(--ink)",
        "--stretch": `${look.stretch}%`,
        "--scale": segment.scale,
      } as CSSProperties}
    >
      <span className="block-body" style={{ width: percent(span, width) }}>
        {label === "inside" && <Title lines={lines} tag={segment.rows > 2 ? tag : ""} />}
        <span className="block-shapes">
          {Array.from({ length: segment.shapes }, (_, i) => <Shape key={i} name={look.shape} color={look.accent} />)}
        </span>
      </span>
      {label !== "inside" && <Title lines={lines} tag={tag} />}
    </button>
  );
}

function Title({ lines, tag }: { lines: string[]; tag: string }) {
  return (
    <span className="block-title">
      {lines.map((line) => <strong key={line}>{line}</strong>)}
      {tag && <small>{tag}</small>}
    </span>
  );
}
