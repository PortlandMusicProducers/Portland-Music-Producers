import { expect, test } from "vitest";
import { homeAnchors, homeComposition } from "../compositions/home";
import { getPhotos } from "../data/index.server";
import { bespoke } from "./bespoke";
import { compositionProblems } from "./check";
import type { CompositionObject } from "./types";

test("the homepage composition is valid", async () => {
  const photos = (await getPhotos()).map((photo) => photo.id);
  expect(compositionProblems(homeComposition, { anchors: homeAnchors, photos, bespoke: Object.keys(bespoke) })).toEqual([]);
});

test("mistakes are reported", () => {
  const shape = (id: string, anchor: string): CompositionObject => ({
    id, anchor, kind: "shape", shape: "disc", color: "red", place: { left: 0, top: 0, width: 10 },
  });
  const check = (...objects: CompositionObject[]) =>
    compositionProblems({ id: "test", objects }, { anchors: ["page"], photos: [], bespoke: [] }).join("; ");

  expect(check(shape("a", "page"), shape("b", "a"))).toBe("");
  expect(check(shape("a", "page"), shape("a", "page"))).toContain("unique");
  expect(check(shape("a", "nowhere"))).toContain("not an anchor");
  expect(check(shape("a", "b"), shape("b", "a"))).toContain("loop");
  expect(check({ ...shape("a", "page"), kind: "photo", photo: "missing" } as CompositionObject)).toContain("no photo");
});
