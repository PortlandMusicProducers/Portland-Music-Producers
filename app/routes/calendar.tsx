import { EventList } from "../components/EventList";
import { CurrentChallenge } from "../components/CurrentChallenge";
import { useToday } from "../components/Today";
import { useSiteLinks } from "../components/useSiteLinks";
import { getChallenges, getEvents } from "../data/index.server";
import { upcomingEvents } from "../domain/schedule";
import { pageMeta } from "../site";
import type { Route } from "./+types/calendar";

export const meta: Route.MetaFunction = () => pageMeta("/calendar/", "Calendar", "Everything coming up at Portland Music Producers, in date order.");

export async function loader() {
  const [events, challenges] = await Promise.all([getEvents(), getChallenges()]);
  return { events, challenges };
}

export default function Calendar({ loaderData: { events, challenges } }: Route.ComponentProps) {
  const upcoming = upcomingEvents(events, useToday());
  const { meetup } = useSiteLinks();
  return (
    <div className="page blue">
      <h1>Calendar</h1>
      <h2>Events</h2>
      {upcoming.length > 0 ? <EventList events={upcoming} /> : <p className="lead">New dates go up on Meetup first.</p>}
      <p className="more"><a href={meetup}>All events on Meetup</a></p>
      <h2>Challenges</h2>
      <CurrentChallenge challenges={challenges} />
    </div>
  );
}
