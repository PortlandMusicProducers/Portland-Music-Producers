import { scheduleState, type ScheduleState } from "../domain/schedule";
import type { ScheduledEntry } from "../domain/types";
import { DateRange } from "./DateRange";
import { Placeholder } from "./Placeholder";
import { SiteLink } from "./SiteLink";
import { useToday } from "./Today";

type Props = { entries: ScheduledEntry[]; show: ScheduleState[]; empty: string; newestFirst?: boolean };

export function ScheduleList({ entries, show, empty, newestFirst }: Props) {
  const today = useToday();
  const visible = entries.filter((entry) => show.includes(scheduleState(entry, today)));
  if (newestFirst) visible.reverse();
  if (visible.length === 0) return <p>{empty}</p>;

  return (
    <ul className="entries">
      {visible.map((entry) => (
        <li key={`${entry.kind}/${entry.slug}`}>
          <SiteLink to={`/${entry.kind}s/${entry.slug}/`}>{entry.title}</SiteLink> <Placeholder show={entry.placeholder} />
          <p>
            {entry.kind === "challenge" ? "Challenge" : "Event"} · <DateRange entry={entry} />
            {entry.time && ` · ${entry.time}`}
            {entry.location && ` · ${entry.location}`}
          </p>
          {entry.summary && <p>{entry.summary}</p>}
        </li>
      ))}
    </ul>
  );
}
