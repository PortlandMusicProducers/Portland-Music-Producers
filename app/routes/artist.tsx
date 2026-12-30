import { data } from "react-router";
import { ArtistFacts } from "../components/ArtistFacts";
import { Html } from "../components/Html";
import { Placeholder } from "../components/Placeholder";
import { SiteLink } from "../components/SiteLink";
import { TrackList } from "../components/TrackList";
import { getArtist, getTracks } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/artist";

export const meta: Route.MetaFunction = ({ params, loaderData }) =>
  pageMeta(`/artists/${params.slug}/`, loaderData?.artist.title);

export async function loader({ params }: Route.LoaderArgs) {
  const [artist, tracks] = await Promise.all([getArtist(params.slug), getTracks({ artist: params.slug })]);
  if (!artist) throw data(null, { status: 404 });
  return { artist, tracks };
}

export default function Artist({ loaderData: { artist, tracks } }: Route.ComponentProps) {
  return (
    <>
      <h1>{artist.title}</h1>
      <Placeholder show={artist.placeholder} />
      <ArtistFacts artist={artist} />
      <Html html={artist.bodyHtml} />
      {artist.links.length > 0 && (
        <ul>{artist.links.map((link) => <li key={link.url}><a href={link.url}>{link.label}</a></li>)}</ul>
      )}
      {tracks.length > 0 && <><h2>Music</h2><TrackList tracks={tracks} /></>}
      <p><SiteLink to="/artists/">All artists</SiteLink></p>
    </>
  );
}
