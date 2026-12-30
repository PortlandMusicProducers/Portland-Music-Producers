import { ScheduleList } from "../components/ScheduleList";
import { SiteLink } from "../components/SiteLink";
import { getChallenges } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenge-archive";

export const meta: Route.MetaFunction = () => pageMeta("/challenges/archive/", "Past challenges");

export async function loader() {
  return { challenges: await getChallenges() };
}

export default function ChallengeArchive({ loaderData: { challenges } }: Route.ComponentProps) {
  return (
    <>
      <h1>Past challenges</h1>
      <ScheduleList entries={challenges} show={["past"]} empty="No past challenges yet." newestFirst />
      <p><SiteLink to="/challenges/">Current and upcoming challenges</SiteLink></p>
    </>
  );
}
