import { data } from "react-router";
import { Html } from "../components/Html";
import { SiteLink } from "../components/SiteLink";
import { useToday } from "../components/Today";
import { useSiteLinks } from "../components/useSiteLinks";
import { getChallenge } from "../data/index.server";
import { challengeState, formatDate } from "../domain/schedule";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenge";

export const meta: Route.MetaFunction = ({ params, loaderData }) =>
  pageMeta(`/challenges/${params.slug}/`, loaderData?.challenge.title, loaderData?.challenge.prompt);

export async function loader({ params }: Route.LoaderArgs) {
  const challenge = await getChallenge(params.slug);
  if (!challenge) throw data(null, { status: 404 });
  return { challenge };
}

export default function Challenge({ loaderData: { challenge } }: Route.ComponentProps) {
  const { discord } = useSiteLinks();
  const state = challengeState(challenge, useToday());
  const { startDate, endDate, when, length } = challenge;
  const timing = startDate && endDate ? `${formatDate(startDate)} to ${formatDate(endDate)}` : when;

  return (
    <div className="page pink">
      <h1>{challenge.title}</h1>
      <p className="prompt">{challenge.prompt}</p>
      <Html html={challenge.bodyHtml} />
      {(timing || length) && (
        <dl className="facts">
          {timing && <div><dt>When</dt><dd>{timing}</dd></div>}
          {length && <div><dt>Length</dt><dd>{length}</dd></div>}
        </dl>
      )}
      {challenge.playlist && <p><a href={challenge.playlist}>Listen to what people made</a></p>}
      <p>
        {state === "past" ? "This one has wrapped, but nothing’s stopping you. " : ""}
        <a href={challenge.link ?? discord}>{state === "past" ? "Share what you make on Discord" : "Take part on Discord"}</a>
      </p>
      <p className="more"><SiteLink to="/challenges/archive/">All past challenges</SiteLink></p>
    </div>
  );
}
