import { ScheduleList } from "../components/ScheduleList";
import { SiteLink } from "../components/SiteLink";
import { getEvents } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/events";

export const meta: Route.MetaFunction = () => pageMeta("/events/", "Events");

export async function loader() {
  return { events: await getEvents() };
}

export default function Events({ loaderData: { events } }: Route.ComponentProps) {
  return (
    <>
      <h1>Events</h1>
      <h2>Upcoming</h2>
      <ScheduleList entries={events} show={["current", "upcoming"]} empty="No events are scheduled right now." />
      <h2>Past</h2>
      <ScheduleList entries={events} show={["past"]} empty="No past events yet." newestFirst />
      <p><SiteLink to="/calendar/">See events and challenges together</SiteLink></p>
    </>
  );
}
