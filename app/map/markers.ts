import type { FeatureCollection, Point } from "geojson";
import type { LayerSpecification } from "maplibre-gl";
import type { MapLocation } from "../domain/types";
import { palette } from "./palette";

/** Everything to experiment with. Sizes are in pixels and stay the same at every zoom. */
export const markerSettings = {
  diameter: 36,
  /** Thickness of the dark ring, included in the diameter. */
  outline: 2.75,
  /** The chosen marker. Its outline grows in proportion. */
  selectedDiameter: 48,
  /** Space between markers at exactly the same position, as a share of the diameter. 0 stacks them. */
  samePositionGap: 1.05,
  /** Place names appear under markers from this zoom. */
  namesFromZoom: 14.5,
  /** How far outside a marker a click or tap still counts. */
  tapReach: 10,
};

/** Turns locations into what the map draws, using the first chosen category of each for its marker. */
export function markerFeatures(locations: MapLocation[], categories: ReadonlySet<string>): FeatureCollection<Point> {
  const atPosition = new Map<string, number>();
  return {
    type: "FeatureCollection",
    features: locations.map((location) => {
      // Places in the same building would hide each other, so they line up side by side.
      const key = location.position.join();
      const place = atPosition.get(key) ?? 0;
      atPosition.set(key, place + 1);
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: location.position },
        properties: {
          id: location.id,
          name: location.name,
          category: location.categories.find((id) => categories.has(id)) ?? location.categories[0],
          place,
        },
      };
    }),
  };
}

const { diameter, selectedDiameter, samePositionGap, namesFromZoom } = markerSettings;

/** Always drawn, however much they overlap. MapLibre multiplies offsets by icon size, so that is divided back out. */
const marker = (scale = 1) => ({
  "icon-image": ["get", "category"],
  "icon-size": scale,
  "icon-allow-overlap": true,
  // Up to six places in one building
  "icon-offset": [
    "match", ["get", "place"],
    ...[1, 2, 3, 4, 5].flatMap((place) => [place, ["literal", [(place * samePositionGap * diameter) / scale, 0]]]),
    ["literal", [0, 0]],
  ],
}) as never as Record<string, never>;

const nameSize = 12;

export const markerLayers: LayerSpecification[] = [
  { id: "marker", type: "symbol", source: "locations", layout: marker() },
  {
    id: "marker-label", type: "symbol", source: "locations", minzoom: namesFromZoom,
    layout: {
      "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": nameSize, "text-max-width": 9,
      "text-anchor": "top", "text-offset": [0, (diameter / 2 + 2) / nameSize],
    },
    paint: { "text-color": palette.ink, "text-halo-color": palette.paper, "text-halo-width": 2 },
  },
  // The chosen place is drawn again above everything else.
  { id: "selected", type: "symbol", source: "selected", layout: marker(selectedDiameter / diameter) },
];
