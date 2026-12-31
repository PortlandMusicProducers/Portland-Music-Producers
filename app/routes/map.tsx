import { getMusicMap } from "../data/index.server";
import { MusicMap } from "../map/MusicMap";
import { pageMeta } from "../site";
import type { Route } from "./+types/map";

const description = "Venues, open mics, recording studios, instrument shops and record stores around Portland, Oregon.";

export const meta: Route.MetaFunction = () => pageMeta("/map/", "Portland Music Map", description);

export const loader = getMusicMap;

export default function MapPage({ loaderData }: Route.ComponentProps) {
  return (
    <div className="page mint map-page">
      <h1>Portland Music Map</h1>
      <p className="lead">{description}</p>
      <MusicMap {...loaderData} />
    </div>
  );
}
