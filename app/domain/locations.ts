import type { MapCategory, MapLocation } from "./types";

export type LocationFilter = { query: string; categories: ReadonlySet<string> };

/** Ignores case, accents and punctuation, so "dantes" finds "Dante's" and "azoth" finds "Azøth". */
export function searchable(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/ø/g, "o").replace(/&/g, "and").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

/** Locations matching the name search that are in at least one chosen category. */
export function filterLocations(locations: MapLocation[], { query, categories }: LocationFilter): MapLocation[] {
  const wanted = searchable(query);
  return locations.filter(
    (location) => location.categories.some((id) => categories.has(id)) && searchable(location.name).includes(wanted),
  );
}

/** Categories that have locations, with how many. A location in two categories counts in both. */
export function usedCategories(categories: MapCategory[], locations: MapLocation[]): (MapCategory & { count: number })[] {
  return categories
    .map((category) => ({ ...category, count: locations.filter(({ categories: ids }) => ids.includes(category.id)).length }))
    .filter(({ count }) => count > 0);
}

/** Alphabetical, ignoring a leading "The". */
export function byName(a: MapLocation, b: MapLocation): number {
  const key = ({ name }: MapLocation) => searchable(name).replace(/^the /, "");
  return key(a).localeCompare(key(b), "en", { numeric: true });
}
