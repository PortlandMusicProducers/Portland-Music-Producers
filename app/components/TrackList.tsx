import { Fragment } from "react";
import type { Track } from "../domain/types";
import { Placeholder } from "./Placeholder";
import { SiteLink } from "./SiteLink";

export function TrackList({ tracks }: { tracks: Track[] }) {
  return (
    <ul className="entries">
      {tracks.map((track) => (
        <li key={track.id} id={track.id}>
          {track.url ? <a href={track.url}>{track.title}</a> : track.title} <Placeholder show={track.placeholder} />
          <p>
            {track.artists.map((artist, i) => (
              <Fragment key={artist.slug}>
                {i > 0 && ", "}
                <SiteLink to={`/artists/${artist.slug}/`}>{artist.title}</SiteLink>
              </Fragment>
            ))}
            {track.genres.length > 0 && ` · ${track.genres.join(", ")}`}
            {track.year && ` · ${track.year}`}
          </p>
          {track.challenge && (
            <p>Made for <SiteLink to={`/challenges/${track.challenge.slug}/`}>{track.challenge.title}</SiteLink></p>
          )}
        </li>
      ))}
    </ul>
  );
}
