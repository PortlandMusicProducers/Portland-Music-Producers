import { expect, test } from "vitest";
import { getMusicMap } from "../data/index.server";
import { byName, filterLocations, usedCategories } from "./locations";
import type { MapLocation } from "./types";

const place = (id: string, name: string, ...categories: string[]): MapLocation => ({ id, name, categories, position: [-122.6, 45.5] });
const places = [place("a", "Dante's", "venue"), place("b", "Azøth", "venue", "mic"), place("c", "The Café", "coffee")];
const find = (query: string, ...categories: string[]) => filterLocations(places, { query, categories: new Set(categories) }).map(({ id }) => id);

test("filters by any of a location's categories", () => {
  expect(find("", "venue", "mic", "coffee")).toEqual(["a", "b", "c"]);
  expect(find("", "mic")).toEqual(["b"]);
  expect(find("", "venue")).toEqual(["a", "b"]);
  expect(find("")).toEqual([]);
});

test("search ignores case, accents and punctuation, and respects categories", () => {
  expect(find("DANTES", "venue")).toEqual(["a"]);
  expect(find("azoth", "mic")).toEqual(["b"]);
  expect(find("cafe", "coffee")).toEqual(["c"]);
  expect(find("cafe", "venue")).toEqual([]);
});

test("counts a location in each of its categories and leaves out empty ones", () => {
  const categories = ["venue", "mic", "coffee", "school"].map((id) => ({ id, name: id }));
  expect(usedCategories(categories, places).map(({ id, count }) => [id, count])).toEqual([["venue", 2], ["mic", 1], ["coffee", 1]]);
});

test("sorts by name without a leading The", () => {
  expect([...places].sort(byName).map(({ id }) => id)).toEqual(["b", "c", "a"]);
});

test("the published map is valid", async () => {
  const { categories, locations } = await getMusicMap();
  expect(locations.length).toBeGreaterThan(0);
  expect(categories.length).toBeGreaterThan(0);
  for (const location of locations) expect(location).not.toHaveProperty("sources");
});
