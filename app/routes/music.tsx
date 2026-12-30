import { TrackList } from "../components/TrackList";
import { getTracks } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/music";

export const meta: Route.MetaFunction = () => pageMeta("/music/", "Community music");

export async function loader() {
  return { tracks: await getTracks() };
}

export default function Music({ loaderData: { tracks } }: Route.ComponentProps) {
  return (
    <>
      <h1>Community music</h1>
      <TrackList tracks={tracks} />
    </>
  );
}
