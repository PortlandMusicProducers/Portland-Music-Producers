import { EventList } from "../components/EventList";
import { EventPoster } from "../components/EventPoster";
import { useToday } from "../components/Today";
import { useSiteLinks } from "../components/useSiteLinks";
import { getEvents } from "../data/index.server";
import { headlineEvent, upcomingEvents } from "../domain/schedule";
import { pageMeta } from "../site";
import type { Route } from "./+types/events";

export const meta: Route.MetaFunction = () =>
  pageMeta("/events/", "Events", "Studio meetups and weekly calls for music makers in Portland, Oregon.");

export async function loader() {
  return { events: await getEvents() };
}

export default function Events({ loaderData: { events } }: Route.ComponentProps) {
  const today = useToday();
  const { meetup } = useSiteLinks();
  const headline = headlineEvent(events, today);
  const others = upcomingEvents(events, today).filter((event) => event !== headline);
  const past = events.filter((event) => event.endDate < today).reverse();

  return (
    <div className="page blue">
      <h1>Events</h1>
      {headline ? <EventPoster event={headline} /> : <p className="lead">New dates go up on Meetup first.</p>}
      {others.length > 0 && <><h2>Also coming up</h2><EventList events={others} /></>}
      <p className="more"><a href={meetup}>All events on Meetup</a></p>
      {past.length > 0 && <><h2>Past events</h2><EventList events={past} past /></>}
    </div>
  );
}
