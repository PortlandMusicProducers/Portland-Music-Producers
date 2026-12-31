import { challengeState, formatDate } from "../domain/schedule";
import type { Challenge } from "../domain/types";
import { SiteLink } from "./SiteLink";
import { useToday } from "./Today";
import { useSiteLinks } from "./useSiteLinks";

/** The running challenge, or an honest note when none has been posted here. */
export function CurrentChallenge({ challenges }: { challenges: Challenge[] }) {
  const today = useToday();
  const { discord } = useSiteLinks();
  const current = challenges.filter((challenge) => challengeState(challenge, today) === "current");
  const next = challenges.filter((challenge) => challengeState(challenge, today) === "upcoming");

  if (current.length === 0 && next.length === 0) {
    return (
      <div className="current-challenge">
        <p className="lead">Challenges run in our Discord. Hop in to see what’s on now, or borrow a prompt from a past one and start today.</p>
        <p><a className="button" href={discord}>Find the current challenge on Discord</a></p>
      </div>
    );
  }
  return [...current, ...next].map((challenge) => (
    <article className="current-challenge" key={challenge.slug}>
      <h3><SiteLink to={`/challenges/${challenge.slug}/`}>{challenge.title}</SiteLink></h3>
      <p className="lead">{challenge.prompt}</p>
      <p>
        {current.includes(challenge)
          ? `On now, until ${formatDate(challenge.endDate!)}`
          : `Starts ${formatDate(challenge.startDate!)}`}
      </p>
      <p><a className="button" href={discord}>Take part on Discord</a></p>
    </article>
  ));
}
