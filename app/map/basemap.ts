import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { palette } from "./palette";

/*
 * How Portland itself is drawn: streets, water, parks, buildings and labels. Nothing here knows
 * about our locations. Change `look` for a new mood, or the layers below for new cartography.
 * Layers are drawn from first to last. Tile contents: https://openmaptiles.org/schema/
 */
const look = {
  land: palette.paper,
  park: "#c5efd9",
  wood: "#d9f3e4",
  water: palette.blue,
  building: "#efe6d3",
  street: "#a5e3c8",
  mainStreet: palette.mint,
  highway: palette.yellow,
  highwayEdge: palette.ink,
  rail: "#b9b2a3",
  border: "#8c867a",
  label: palette.ink,
  waterLabel: palette.paper,
};

const source = "openmaptiles";
const regular = ["Noto Sans Regular"];
const bold = ["Noto Sans Bold"];

/** Line width that grows as you zoom in: [zoom, pixels] pairs. */
const width = (...stops: [number, number][]) =>
  ["interpolate", ["exponential", 1.5], ["zoom"], ...stops.flat()] as unknown as number;
/** The same, with ramps at half the width of the highway itself. */
const rampWidth = (...stops: [number, number][]) =>
  ["interpolate", ["exponential", 1.5], ["zoom"],
    ...stops.flatMap(([zoom, pixels]) => [zoom, ["case", ["==", ["get", "ramp"], 1], pixels / 2, pixels]])] as unknown as number;
const roads = (...classes: string[]) => ["in", ["get", "class"], ["literal", classes]] as never;
const waterText = { "text-field": ["get", "name"], "text-font": bold, "text-size": 13, "text-letter-spacing": 0.12 } as never as Record<string, never>;
const round = { "line-cap": "round", "line-join": "round" } as const;

const layers: LayerSpecification[] = [
  { id: "land", type: "background", paint: { "background-color": look.land } },
  {
    id: "wood", type: "fill", source, "source-layer": "landcover",
    filter: ["in", ["get", "class"], ["literal", ["wood", "grass"]]],
    paint: { "fill-color": look.wood },
  },
  { id: "park", type: "fill", source, "source-layer": "park", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": look.park } },
  { id: "water", type: "fill", source, "source-layer": "water", filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "fill-color": look.water } },
  {
    id: "stream", type: "line", source, "source-layer": "waterway", minzoom: 11, filter: ["!=", ["get", "brunnel"], "tunnel"],
    paint: { "line-color": look.water, "line-width": width([11, 0.5], [16, 3]) },
  },
  {
    id: "building", type: "fill", source, "source-layer": "building", minzoom: 14,
    paint: { "fill-color": look.building, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 1] },
  },

  {
    id: "rail", type: "line", source, "source-layer": "transportation", minzoom: 12, filter: roads("rail", "transit"),
    paint: { "line-color": look.rail, "line-width": 1.5, "line-dasharray": [4, 2] },
  },
  {
    id: "street", type: "line", source, "source-layer": "transportation", minzoom: 12, filter: roads("minor", "service"), layout: round,
    paint: { "line-color": look.street, "line-width": width([12, 0.5], [15, 3], [18, 14]) },
  },
  {
    id: "main-street", type: "line", source, "source-layer": "transportation", minzoom: 9, filter: roads("primary", "secondary", "tertiary"), layout: round,
    paint: { "line-color": look.mainStreet, "line-width": width([9, 0.6], [12, 2.2], [15, 7], [18, 22]) },
  },
  {
    id: "highway-edge", type: "line", source, "source-layer": "transportation", minzoom: 6, filter: roads("motorway", "trunk"), layout: round,
    paint: { "line-color": look.highwayEdge, "line-width": rampWidth([6, 1.4], [10, 3], [13, 5.5], [18, 20]) },
  },
  {
    id: "highway", type: "line", source, "source-layer": "transportation", minzoom: 6, filter: roads("motorway", "trunk"), layout: round,
    paint: { "line-color": look.highway, "line-width": rampWidth([6, 0.6], [10, 1.6], [13, 3.5], [18, 17]) },
  },
  {
    id: "border", type: "line", source, "source-layer": "boundary",
    filter: ["all", ["<=", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
    paint: { "line-color": look.border, "line-width": 1, "line-dasharray": [3, 3] },
  },

  {
    id: "river-label", type: "symbol", source, "source-layer": "waterway", minzoom: 10, filter: ["==", ["get", "class"], "river"],
    layout: { ...waterText, "symbol-placement": "line", "symbol-spacing": 500 },
    paint: { "text-color": look.waterLabel, "text-halo-color": look.water, "text-halo-width": 2 },
  },
  {
    id: "lake-label", type: "symbol", source, "source-layer": "water_name", minzoom: 10, filter: ["==", ["geometry-type"], "Point"],
    layout: waterText,
    paint: { "text-color": look.waterLabel, "text-halo-color": look.water, "text-halo-width": 2 },
  },
  {
    id: "street-label", type: "symbol", source, "source-layer": "transportation_name", minzoom: 13,
    filter: roads("primary", "secondary", "tertiary", "minor"),
    layout: { "text-field": ["get", "name"], "text-font": regular, "text-size": width([13, 11], [17, 14]), "symbol-placement": "line" },
    paint: { "text-color": look.label, "text-halo-color": look.land, "text-halo-width": 1.5 },
  },
  {
    id: "neighborhood-label", type: "symbol", source, "source-layer": "place", minzoom: 11.5, maxzoom: 15,
    filter: roads("suburb", "neighbourhood", "quarter"),
    layout: { "text-field": ["get", "name"], "text-font": bold, "text-size": 12, "text-max-width": 7 },
    paint: { "text-color": look.label, "text-opacity": 0.75, "text-halo-color": look.land, "text-halo-width": 1.5 },
  },
  {
    id: "town-label", type: "symbol", source, "source-layer": "place", maxzoom: 13, filter: roads("city", "town", "village"),
    layout: {
      "text-field": ["get", "name"], "text-font": bold, "text-max-width": 7,
      "text-size": ["match", ["get", "class"], "city", 19, "town", 14, 12], "symbol-sort-key": ["get", "rank"],
    },
    paint: { "text-color": look.label, "text-halo-color": look.land, "text-halo-width": 2 },
  },
];

export const basemap: StyleSpecification = {
  version: 8,
  // Credits for OpenFreeMap, OpenMapTiles and OpenStreetMap come with this source and must stay visible.
  sources: { [source]: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  layers,
};
