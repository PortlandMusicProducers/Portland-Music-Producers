import type { WorldSpec } from "../types";

/**
 * The homepage world. Every rule describes a kind of thing, never a particular piece of content,
 * so new sections, text, photos and artwork become walkable without touching this file.
 */
export const homeWorld: WorldSpec = {
  id: "home",
  surfaces: [
    // Artwork (anything placed by a composition). Painted shapes are solid blocks.
    // Painted pieces inside a button are instruments, pressed by landing on them.
    { select: "[data-object] button *", edge: "box", painted: true, solid: true, onLand: "press" },
    // Discs are springy.
    { select: "[data-object] circle, [data-object] ellipse", edge: "fill", solid: true, bounce: 1.45 },
    // Shapes with gaps through them, like arcs, are frames: walk through, stand on each band.
    { select: "[data-object] svg *", edge: "fill", solid: true, open: true },
    { select: "[data-object] *", edge: "box", painted: true, solid: true },

    // Photos and video: stand on top, or underneath on their bottom edge.
    { select: "img, video", edge: "box", bottom: true },

    // Anything with a visible background or border: bands, buttons, cards, the header.
    { select: "body *", edge: "box", painted: true },

    // All visible text, line by line. Text with capitals at least this fraction of the
    // character's height becomes terrain shaped like its letters.
    { select: "body", edge: "text", letters: 0.45 },
  ],
  portals: "[data-portal]",
};
