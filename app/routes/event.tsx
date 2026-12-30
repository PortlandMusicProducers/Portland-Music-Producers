import { data } from "react-router";
import { DateRange } from "../components/DateRange";
import { Html } from "../components/Html";
import { Placeholder } from "../components/Placeholder";
import { SiteLink } from "../components/SiteLink";
import { getEvent } from "../data/index.server";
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
  return (
    <>
      <h1>{event.title}</h1>
      <Placeholder show={event.placeholder} />
      <p><DateRange entry={event} />{event.time && `, ${event.time}`}</p>
      {event.location && <p>{event.location}</p>}
      <Html html={event.bodyHtml} />
      {event.link && <p><a href={event.link}>Event details</a></p>}
      <p><SiteLink to="/events/">All events</SiteLink></p>
    </>
  );
}
