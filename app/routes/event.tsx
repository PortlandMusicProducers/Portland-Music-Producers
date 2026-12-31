import { data } from "react-router";
import { Html } from "../components/Html";
import { Picture } from "../components/Picture";
import { SiteLink } from "../components/SiteLink";
import { useToday } from "../components/Today";
import { getEvent } from "../data/index.server";
import { formatDate } from "../domain/schedule";
import { pageMeta } from "../site";
import type { Route } from "./+types/event";

export const meta: Route.MetaFunction = ({ params, loaderData }) =>
  pageMeta(`/events/${params.slug}/`, loaderData?.event.title, loaderData?.event.summary);

export async function loader({ params }: Route.LoaderArgs) {
  const event = await getEvent(params.slug);
  if (!event) throw data(null, { status: 404 });
  return { event };
}

export default function Event({ loaderData: { event } }: Route.ComponentProps) {
  const over = event.endDate < useToday();
  return (
    <div className="page blue">
      <h1>{event.title}</h1>
      <div className="event-page">
        <div>
          <p className="lead">
            <time dateTime={event.startDate}>{formatDate(event.startDate)}</time>
            {event.time && `, ${event.time}`}
            {event.location && <><br />{event.location}</>}
          </p>
          <Html html={event.bodyHtml} />
          <p>{over ? "This event has finished." : <a className="button" href={event.rsvp}>RSVP on Meetup</a>}</p>
          <p className="more"><SiteLink to="/events/">All events</SiteLink></p>
        </div>
        {event.flyer && (
          <Picture image={event.flyer} alt={`Flyer for ${event.title}`} sizes="(max-width: 45rem) 90vw, 40vw" className="flyer" priority />
        )}
      </div>
    </div>
  );
}
