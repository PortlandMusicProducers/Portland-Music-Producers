import { RandomChallenge } from "../components/RandomChallenge";
import { SiteLink } from "../components/SiteLink";
import { useToday } from "../components/Today";
import { getChallenges } from "../data/index.server";
import { challengeState } from "../domain/schedule";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenge-archive";

export const meta: Route.MetaFunction = () =>
  pageMeta("/challenges/archive/", "Past challenges", "Every music challenge the community has taken on. Borrow a prompt and start something.");

export async function loader() {
  return { challenges: await getChallenges() };
}

export default function ChallengeArchive({ loaderData: { challenges } }: Route.ComponentProps) {
  const today = useToday();
  const past = challenges.filter((challenge) => challengeState(challenge, today) === "past");
  return (
    <div className="page pink">
      <h1>Past challenges</h1>
      <p className="lead">{past.length} prompts the community has already taken on. They all still work.</p>
      <RandomChallenge challenges={past} />
      <ul className="archive">
        {past.map((challenge) => (
          <li key={challenge.slug}>
            <h2><SiteLink to={`/challenges/${challenge.slug}/`}>{challenge.title}</SiteLink></h2>
            <p>{challenge.prompt}</p>
          </li>
        ))}
      </ul>
      <p className="more"><SiteLink to="/challenges/">Current challenge</SiteLink></p>
    </div>
  );
}
