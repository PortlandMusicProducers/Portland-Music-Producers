import { Placeholder } from "../components/Placeholder";
import { SiteLink } from "../components/SiteLink";
import { getPhotos } from "../data/index.server";
import { pageMeta } from "../site";
import type { Route } from "./+types/photos";

export const meta: Route.MetaFunction = () => pageMeta("/photos/", "Community photos");

export async function loader() {
  return { photos: await getPhotos() };
}

export default function Photos({ loaderData: { photos } }: Route.ComponentProps) {
  return (
    <>
      <h1>Community photos</h1>
      <div className="photos">
        {photos.map((photo, i) => (
          <figure key={photo.image ?? i}>
            {photo.image && <img src={`/images/photos/${photo.image}`} alt={photo.alt} loading="lazy" />}
            <figcaption>
              <Placeholder show={photo.placeholder} /> {photo.caption}
              {photo.credit && `. Photo: ${photo.credit}`}
              {photo.event && <>. <SiteLink to={`/events/${photo.event.slug}/`}>{photo.event.title}</SiteLink></>}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
