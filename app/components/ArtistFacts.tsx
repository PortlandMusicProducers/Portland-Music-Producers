import type { Artist } from "../domain/types";

export function ArtistFacts({ artist }: { artist: Artist }) {
  return (
    <dl>
      {artist.genres.length > 0 && <><dt>Genres</dt><dd>{artist.genres.join(", ")}</dd></>}
      {artist.skills.length > 0 && <><dt>Skills</dt><dd>{artist.skills.join(", ")}</dd></>}
      {artist.collaboration.length > 0 && <><dt>Open to collaborating on</dt><dd>{artist.collaboration.join(", ")}</dd></>}
    </dl>
  );
}
