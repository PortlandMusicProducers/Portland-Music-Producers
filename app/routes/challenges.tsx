import type { CSSProperties } from "react";
import { ChallengeCalendar } from "../challenge-calendar/ChallengeCalendar";
import { chooseLooks } from "../challenge-calendar/looks";
import { CurrentChallenge } from "../components/CurrentChallenge";
import { SiteLink } from "../components/SiteLink";
import { getChallengeCalendar, getChallenges } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenges";

const year = 2027;

export const meta: Route.MetaFunction = () =>
  pageMeta("/challenges/", "Music challenges", "Creative prompts that get songs started and finished, from Portland Music Producers.");

export async function loader() {
  const [challenges, calendar] = await Promise.all([getChallenges(), getChallengeCalendar(year)]);
  return { challenges, calendar };
}

export default function Challenges({ loaderData: { challenges, calendar } }: Route.ComponentProps) {
  // Anything in the calendar is already on this page. The rest ran before we kept dates.
  const earlier = challenges.filter(({ slug }) => !calendar.some((entry) => entry.slug === slug));
  const looks = chooseLooks(earlier.map(({ slug }) => slug));
  return (
    <>
      <div className="page pink challenges-top">
        <h1>Music challenges</h1>
        <div>
          <p className="lead">A prompt, a deadline and other people doing it too. It’s how a lot of our songs get finished.</p>
          <section aria-labelledby="current-challenge-title">
            <h2 id="current-challenge-title">Current challenge</h2>
            <CurrentChallenge challenges={challenges} />
          </section>
        </div>
      </div>
      <ChallengeCalendar year={year} challenges={calendar} />
      <section className="earlier-challenges" id="earlier" aria-labelledby="earlier-title">
        <h2 id="earlier-title">Before {year}</h2>
        <p className="lead">{earlier.length} challenges the community has already taken on. They all still work.</p>
        <ul>
          {earlier.map(({ slug, title }) => {
            const { color, stretch } = looks.get(slug)!;
            return (
              <li key={slug}>
                <SiteLink
                  to={`/challenges/${slug}/`}
                  style={{ "--color": `var(--${color})`, "--on-color": color === "blue" ? "var(--paper)" : "var(--ink)", "--stretch": `${stretch}%` } as CSSProperties}
                >
                  {title}
                </SiteLink>
              </li>
            );
          })}
        </ul>
        <p className="more"><SiteLink to="/challenges/archive/">Browse past challenges</SiteLink></p>
      </section>
    </>
  );
}
