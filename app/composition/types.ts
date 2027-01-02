/**
 * Typed descriptions of freeform artwork: what an object is, where it sits and how it behaves.
 * Everything here is plain data, so a person, an AI assistant or a future visual editor can
 * all change the same properties. Drawing happens in Anchor.tsx.
 */

export type Color = "ink" | "paper" | "yellow" | "red" | "blue" | "pink" | "mint";

/**
 * Position relative to an anchor. Numbers are percentages of the anchor's width (left, right,
 * width) or height (top, bottom), so 0 is the edge and negative values hang outside.
 */
export type Placement = {
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  width: number;
  /** Limits on width, in pixels. */
  minWidth?: number;
  maxWidth?: number;
  /** Degrees, clockwise. */
  rotate?: number;
  /** "behind" sits under the section's content, "front" sits over it. */
  layer?: "behind" | "front";
};

/** Optional motion. All of it is decorative and switched off for people who prefer less motion. */
export type Behavior = "drift-up" | "drift-down";

type Base = {
  /** Permanent and unique within the composition, such as "hero.sun". */
  id: string;
  /** The id of an <Anchor>, or of another object to attach to. */
  anchor: string;
  place: Placement;
  /** Changes for small screens. "hidden" leaves the object out. */
  small?: Partial<Placement> | "hidden";
  behavior?: Behavior;
};

export type ShapeName = "disc" | "arc" | "steps" | "landing" | "stripes" | "half";

export type CompositionObject =
  | (Base & { kind: "shape"; shape: ShapeName; color: Color })
  | (Base & { kind: "photo"; photo: string; cut?: "none" | "arch" | "round" })
  /** Anything bespoke: a React component registered in bespoke.tsx. */
  | (Base & { kind: "bespoke"; component: string });

export type Composition = { id: string; objects: CompositionObject[] };
