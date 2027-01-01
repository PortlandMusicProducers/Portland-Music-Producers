// The only file that runs MapLibre. MapCanvas.tsx loads it on demand, so no other page downloads it.
import { type GeoJSONSource, Map as MapLibreMap, NavigationControl, type Point, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapCategory, MapLocation } from "../domain/types";
import { basemap } from "./basemap";
import { markerSvg } from "./categoryStyles";
import { markerFeatures, markerLayers, markerSettings } from "./markers";

setWorkerUrl(workerUrl);

const portland = { center: [-122.655, 45.527] as [number, number], zoom: 11.2 };
/** Close enough to see the streets around a place. */
const closeUp = 15;

export type MapView = {
  show(locations: MapLocation[], categories: ReadonlySet<string>): void;
  highlight(location: MapLocation | undefined): void;
  travelTo(location: MapLocation): void;
  destroy(): void;
};

export async function createMap(
  container: HTMLElement,
  categories: MapCategory[],
  onSelect: (id: string | undefined) => void,
): Promise<MapView> {
  const map = new MapLibreMap({
    container,
    style: basemap,
    ...portland,
    minZoom: 6,
    maxZoom: 18,
    attributionControl: { compact: false },
    // On touchscreens one finger scrolls the page and two move the map.
    cooperativeGestures: matchMedia("(pointer: coarse)").matches,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");

  await Promise.all([map.once("style.load"), ...categories.map(({ id }) => addMarkerImage(map, id))]);

  const empty = markerFeatures([], new Set());
  map.addSource("locations", { type: "geojson", data: empty });
  map.addSource("selected", { type: "geojson", data: empty });
  for (const layer of markerLayers) map.addLayer(layer);

  const locations = map.getSource("locations") as GeoJSONSource;
  const selected = map.getSource("selected") as GeoJSONSource;

  map.on("click", ({ point }) => onSelect(markerAt(map, point)));
  map.on("mousemove", ({ point }) => {
    map.getCanvas().style.cursor = markerAt(map, point) ? "pointer" : "";
  });

  // Kept so a chosen place uses the same marker and offset as in the full set.
  let shown = empty;
  return {
    show(visible, chosen) {
      shown = markerFeatures(visible, chosen);
      locations.setData(shown);
    },
    highlight(location) {
      const features = shown.features.filter(({ properties }) => properties?.id === location?.id);
      selected.setData({ type: "FeatureCollection", features });
    },
    travelTo: ({ position }) => void map.flyTo({ center: position, zoom: Math.max(map.getZoom(), closeUp) }),
    destroy: () => map.remove(),
  };
}

/** The id of the front marker at a point or, failing that, of the nearest one within reach. */
function markerAt(map: MapLibreMap, point: Point): string | undefined {
  const layers = ["selected", "marker", "marker-label"];
  const [front] = map.queryRenderedFeatures(point, { layers });
  if (front) return front.properties.id;

  const reach = markerSettings.tapReach;
  const nearby = map.queryRenderedFeatures([[point.x - reach, point.y - reach], [point.x + reach, point.y + reach]], { layers });
  const distance = ({ geometry }: (typeof nearby)[number]) =>
    map.project((geometry as GeoJSON.Point).coordinates as [number, number]).dist(point);
  return nearby.sort((a, b) => distance(a) - distance(b))[0]?.properties.id;
}

/** Drawn at three times its size, so it stays sharp on phones and when enlarged. */
export async function addMarkerImage(map: MapLibreMap, categoryId: string) {
  const { diameter, outline } = markerSettings;
  const sharpness = 3;
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(markerSvg(categoryId, diameter * sharpness, (outline * 36) / diameter))}`;
  await image.decode();
  map.addImage(categoryId, image, { pixelRatio: sharpness });
}
