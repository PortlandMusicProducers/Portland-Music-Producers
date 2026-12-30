import { Placeholder } from "../components/Placeholder";
import { getLinks } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/map";

export const meta: Route.MetaFunction = () => pageMeta("/map/", "Portland music map");

export async function loader() {
  return { mapEmbed: (await getLinks()).mapEmbed };
}

export default function Map({ loaderData: { mapEmbed } }: Route.ComponentProps) {
  return (
    <>
      <h1>Portland music map</h1>
      {mapEmbed ? (
        <iframe src={mapEmbed} title="Portland music map" height={600} loading="lazy" />
      ) : (
        <p><Placeholder needs="Google My Maps embed link" /></p>
      )}
    </>
  );
}
