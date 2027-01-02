import type { Composition } from "../composition/types";

/** Places on the homepage that artwork can attach to. Each matches an <Anchor> in routes/home.tsx. */
export const homeAnchors = ["hero", "hero.photo", "events", "about", "about.photos", "challenges", "map", "join"] as const;

/** The homepage's freeform artwork. Safe to rearrange: none of the content depends on it. */
export const homeComposition: Composition = {
  id: "home",
  objects: [
    // Opening
    {
      id: "hero.sun", kind: "shape", shape: "disc", color: "red", anchor: "hero.photo",
      place: { left: -9, top: -7, width: 27 }, small: { left: 66, top: -14, width: 30 }, behavior: "drift-down",
    },
    {
      id: "hero.arc", kind: "shape", shape: "arc", color: "pink", anchor: "hero",
      place: { left: 0, bottom: 0, width: 22, maxWidth: 380 }, small: "hidden",
    },
    {
      id: "hero.bars", kind: "bespoke", component: "tone-bars", anchor: "hero.photo",
      place: { left: -14, bottom: -9, width: 36, layer: "front" }, small: { left: 4, bottom: -13, width: 44 },
    },
    {
      // The same steps as before, reaching further left to make a landing wide enough for the door.
      // Their height sets the room left under the hero photo in home.css: change both together.
      id: "hero.steps", kind: "shape", shape: "landing", color: "blue", anchor: "hero",
      place: { right: 0, bottom: -0.1, width: 36, layer: "front" }, small: { width: 57 },
    },
    {
      // The guildhall door, on the landing (the right 36% of the steps), with room to stand in front.
      id: "hero.door", kind: "bespoke", component: "guild-door", anchor: "hero.steps",
      place: { right: 5.5, bottom: 100, width: 15.3, minWidth: 40 },
    },

    // Events
    {
      id: "events.half", kind: "shape", shape: "half", color: "mint", anchor: "events",
      place: { right: 6, bottom: -0.1, width: 24 }, small: { right: -8, width: 46 },
    },

    // About
    {
      id: "about.jam", kind: "photo", photo: "park-jam", cut: "arch", anchor: "about.photos",
      place: { right: 0, top: -16, width: 37, layer: "front" }, small: { right: -2, top: 52, width: 46 },
    },
    {
      id: "about.jam.dot", kind: "shape", shape: "disc", color: "blue", anchor: "about.jam",
      place: { right: -9, bottom: -7, width: 34 },
    },

    // Challenges
    {
      id: "challenges.arc", kind: "shape", shape: "arc", color: "red", anchor: "challenges",
      place: { right: 0, top: 0, width: 25, rotate: 90 }, small: { width: 38 },
    },

    // Map
    {
      id: "map.stripes", kind: "shape", shape: "stripes", color: "ink", anchor: "map",
      place: { right: 5, top: -0.1, width: 17, rotate: 180 }, small: { width: 30, right: 4 },
    },

    // Join
    {
      id: "join.disc", kind: "shape", shape: "disc", color: "yellow", anchor: "join",
      place: { right: -7, bottom: -12, width: 36 }, small: { right: -22, bottom: -5, width: 74 }, behavior: "drift-up",
    },
  ],
};
