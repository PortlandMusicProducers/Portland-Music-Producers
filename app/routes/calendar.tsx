import { ScheduleList } from "../components/ScheduleList";
import { getChallenges, getEvents } from "../data/index.server";
import { byStartDate } from "../domain/schedule";
import { pageMeta } from "../site";
import type { Route } from "./+types/calendar";

export const meta: Route.MetaFunction = () => pageMeta("/calendar/", "Calendar");

export async function loader() {
  const [events, challenges] = await Promise.all([getEvents(), getChallenges()]);
  return { entries: [...events, ...challenges].sort(byStartDate) };
}

export default function Calendar({ loaderData: { entries } }: Route.ComponentProps) {
  return (
    <>
      <h1>Calendar</h1>
      <p>Events and challenges, in date order.</p>
      <ScheduleList entries={entries} show={["current", "upcoming"]} empty="Nothing is scheduled right now." />
    </>
  );
}
