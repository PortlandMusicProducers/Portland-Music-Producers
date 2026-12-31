import { CurrentChallenge } from "../components/CurrentChallenge";
import { SiteLink } from "../components/SiteLink";
import { getChallenges } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenges";

export const meta: Route.MetaFunction = () =>
  pageMeta("/challenges/", "Music challenges", "Creative prompts that get songs started and finished, from Portland Music Producers.");

export async function loader() {
  return { challenges: await getChallenges() };
}

export default function Challenges({ loaderData: { challenges } }: Route.ComponentProps) {
  return (
    <div className="page pink">
      <h1>Music challenges</h1>
      <p className="lead">A prompt, a deadline and other people doing it too. It’s how a lot of our songs get finished.</p>
      <h2>Current challenge</h2>
      <CurrentChallenge challenges={challenges} />
      <p className="more"><SiteLink to="/challenges/archive/">Browse past challenges</SiteLink></p>
    </div>
  );
}
