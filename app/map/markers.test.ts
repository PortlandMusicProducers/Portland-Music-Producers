import { expect, test } from "vitest";
import type { MapLocation } from "../domain/types";
import { markerFeatures } from "./markers";

const at = (id: string, position: [number, number], ...categories: string[]): MapLocation => ({ id, name: id, categories, position });

test("every location gets a marker, and shared positions are told apart", () => {
  const { features } = markerFeatures([at("a", [1, 2], "x"), at("b", [1, 2], "x"), at("c", [3, 4], "x")], new Set(["x"]));
  expect(features.map(({ properties }) => [properties?.id, properties?.place])).toEqual([["a", 0], ["b", 1], ["c", 0]]);
});

test("the marker uses a category that is switched on", () => {
  const { features } = markerFeatures([at("a", [1, 2], "x", "y")], new Set(["y"]));
  expect(features[0]?.properties?.category).toBe("y");
});
