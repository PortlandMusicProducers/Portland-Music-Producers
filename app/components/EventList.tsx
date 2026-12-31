import { formatDate } from "../domain/schedule";
import type { CommunityEvent } from "../domain/types";
import { SiteLink } from "./SiteLink";

export function EventList({ events, past }: { events: CommunityEvent[]; past?: boolean }) {
  return (
    <ul className="event-list">
      {events.map((event) => (
        <li key={event.slug}>
          <p className="event-when">
            <time dateTime={event.startDate}>{formatDate(event.startDate, { weekday: "short", month: "short", day: "numeric" })}</time>
            {event.time && <span>{event.time}</span>}
          </p>
          <div>
            <h3><SiteLink to={`/events/${event.slug}/`}>{event.title}</SiteLink></h3>
            <p>{[event.location, event.summary].filter(Boolean).join(". ")}</p>
          </div>
          {!past && <a className="button small" href={event.rsvp} aria-label={`RSVP for ${event.title}, ${formatDate(event.startDate)}`}>RSVP</a>}
        </li>
      ))}
    </ul>
  );
}
