import { formatDate } from "../domain/schedule";
import type { CommunityEvent } from "../domain/types";
import { Picture } from "./Picture";
import { SiteLink } from "./SiteLink";

/** The next big event, set like a gig poster. */
export function EventPoster({ event }: { event: CommunityEvent }) {
  const part = (options: Intl.DateTimeFormatOptions) => formatDate(event.startDate, options);
  return (
    <article className="poster" data-flyer={event.flyer ? "" : undefined}>
      <time className="poster-date" dateTime={event.startDate} aria-label={formatDate(event.startDate)}>
        <span>{part({ weekday: "short" })}</span>
        <b>{part({ day: "numeric" })}</b>
        <span>{part({ month: "short" })}</span>
      </time>
      <div className="poster-details">
        <h3><SiteLink to={`/events/${event.slug}/`}>{event.title}</SiteLink></h3>
        <p className="poster-where">{[event.time, event.location].filter(Boolean).join(", ")}</p>
        {event.summary && <p>{event.summary}</p>}
        <p><a className="button" href={event.rsvp} aria-label={`RSVP on Meetup for ${event.title}`}>RSVP on Meetup</a></p>
      </div>
      {event.flyer && (
        <Picture image={event.flyer} alt={`Flyer for ${event.title}`} sizes="(max-width: 45rem) 80vw, 28vw" className="flyer" />
      )}
    </article>
  );
}
