import { Picture } from "../components/Picture";
import { getPhotos } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/photos";

export const meta: Route.MetaFunction = () => pageMeta("/photos/", "Photos", "Studio meetups, park jams and the people of Portland Music Producers.");

export async function loader() {
  return { photos: await getPhotos() };
}

export default function Photos({ loaderData: { photos } }: Route.ComponentProps) {
  return (
    <div className="page yellow">
      <h1>Photos</h1>
      <div className="gallery">
        {photos.map((photo, i) => (
          <figure key={photo.id} data-tall={photo.image.height > photo.image.width ? "" : undefined}>
            <Picture image={photo.image} alt={photo.alt} sizes="(max-width: 45rem) 92vw, 60vw" priority={i === 0} />
            <figcaption>{photo.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
