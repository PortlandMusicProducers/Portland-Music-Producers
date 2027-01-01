// Draws the map once, without controls, for scripts/export-map-preview.mjs to photograph.
// It uses the same basemap, icons and marker layers as the music map. No page on the site loads it.
import { Map as MapLibreMap, type MapOptions } from "maplibre-gl";
import type { MapCategory, MapLocation } from "../domain/types";
import { basemap } from "../map/basemap";
import { addMarkerImage } from "../map/engine";
import { markerFeatures, markerLayers } from "../map/markers";

export async function drawPreview(view: Pick<MapOptions, "center" | "zoom">, categories: MapCategory[], locations: MapLocation[]) {
  const map = new MapLibreMap({
    container: "map", style: basemap, ...view, interactive: false, attributionControl: false, fadeDuration: 0,
  });
  const failed = new Promise<never>((_, reject) => map.on("error", ({ error }) => reject(error)));
  const drawn = (async () => {
    await map.once("style.load");
    await Promise.all(categories.map(({ id }) => addMarkerImage(map, id)));
    const empty = markerFeatures([], new Set());
    map.addSource("locations", { type: "geojson", data: markerFeatures(locations, new Set(categories.map(({ id }) => id))) });
    map.addSource("selected", { type: "geojson", data: empty });
    for (const layer of markerLayers) map.addLayer(layer);
    await map.once("idle");
  })();
  await Promise.race([drawn, failed]);
  const bounds = map.getBounds();
  return locations.filter(({ position }) => bounds.contains(position)).length;
}
