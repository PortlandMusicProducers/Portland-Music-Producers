import { ArtistFacts } from "../components/ArtistFacts";
import { Placeholder } from "../components/Placeholder";
import { SiteLink } from "../components/SiteLink";
import { getArtists } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/artists";

export const meta: Route.MetaFunction = () => pageMeta("/artists/", "Artists");

export async function loader() {
  return { artists: await getArtists() };
}

export default function Artists({ loaderData: { artists } }: Route.ComponentProps) {
  return (
    <>
      <h1>Artists</h1>
      <ul className="entries">
        {artists.map((artist) => (
          <li key={artist.slug}>
            <h2><SiteLink to={`/artists/${artist.slug}/`}>{artist.title}</SiteLink></h2>
            <Placeholder show={artist.placeholder} />
            <ArtistFacts artist={artist} />
          </li>
        ))}
      </ul>
    </>
  );
}
