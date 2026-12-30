import { data } from "react-router";
import { DateRange } from "../components/DateRange";
import { Html } from "../components/Html";
import { Placeholder } from "../components/Placeholder";
import { SiteLink } from "../components/SiteLink";
import { TrackList } from "../components/TrackList";
import { getChallenge, getTracks } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/challenge";

export const meta: Route.MetaFunction = ({ params, loaderData }) =>
  pageMeta(`/challenges/${params.slug}/`, loaderData?.challenge.title, loaderData?.challenge.summary);

export async function loader({ params }: Route.LoaderArgs) {
  const [challenge, tracks] = await Promise.all([getChallenge(params.slug), getTracks({ challenge: params.slug })]);
  if (!challenge) throw data(null, { status: 404 });
  return { challenge, tracks };
}

export default function Challenge({ loaderData: { challenge, tracks } }: Route.ComponentProps) {
  return (
    <>
      <h1>{challenge.title}</h1>
      <Placeholder show={challenge.placeholder} />
      <p><DateRange entry={challenge} /></p>
      <Html html={challenge.bodyHtml} />
      {challenge.link && <p><a href={challenge.link}>Take part</a></p>}
      {challenge.playlist && <p><a href={challenge.playlist}>Listen to the playlist</a></p>}
      {tracks.length > 0 && <><h2>Music from this challenge</h2><TrackList tracks={tracks} /></>}
      <p><SiteLink to="/challenges/">Challenges</SiteLink> · <SiteLink to="/challenges/archive/">Past challenges</SiteLink></p>
    </>
  );
}
