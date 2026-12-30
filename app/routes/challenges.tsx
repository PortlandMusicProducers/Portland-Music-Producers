import { ScheduleList } from "../components/ScheduleList";
import { SiteLink } from "../components/SiteLink";
import { getChallenges } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenges";

export const meta: Route.MetaFunction = () => pageMeta("/challenges/", "Music challenges");

export async function loader() {
  return { challenges: await getChallenges() };
}

export default function Challenges({ loaderData: { challenges } }: Route.ComponentProps) {
  return (
    <>
      <h1>Music challenges</h1>
      <h2>Current</h2>
      <ScheduleList entries={challenges} show={["current"]} empty="No challenge is running right now." />
      <h2>Upcoming</h2>
      <ScheduleList entries={challenges} show={["upcoming"]} empty="No upcoming challenges have been announced yet." />
      <p><SiteLink to="/challenges/archive/">Past challenges</SiteLink></p>
    </>
  );
}
