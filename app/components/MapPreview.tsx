import type { MapPreviewImages } from "../domain/types";
import { SiteLink } from "./SiteLink";

const files = ({ id, widths }: MapPreviewImages["wide"]) => widths.map((width) => `/images/${id}-${width}.webp ${width}w`).join(", ");

/**
 * A picture of our map that opens the real one, so the homepage never loads the map itself.
 * After changing the map, run `npm run export-map-preview` to take new pictures.
 */
export function MapPreview({ wide, tall }: MapPreviewImages) {
  return (
    <div className="map-preview">
      <SiteLink to="/map/" className="map-poster">
        <picture>
          <source media="(max-width: 45rem)" srcSet={files(tall)} sizes="92vw" width={tall.width} height={tall.height} />
          <img
            src={`/images/${wide.id}-${wide.widths[0]}.webp`} srcSet={files(wide)} sizes="92vw" width={wide.width} height={wide.height}
            alt="Map of Portland dotted with colorful markers for music places." loading="lazy" decoding="async"
          />
        </picture>
        <span className="button">Explore the map</span>
      </SiteLink>
      {/* Required wherever the map is shown. Outside the link above, because links can't contain links. */}
      <p className="map-credit">
        <a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a>{" "}
        Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
      </p>
    </div>
  );
}
