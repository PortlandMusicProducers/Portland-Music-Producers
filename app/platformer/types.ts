/**
 * A platformer world is plain data: rules for which parts of an ordinary page the character can
 * stand on. Rules describe kinds of things (text, photos, painted artwork), not particular content,
 * and edges are read from the page as it is actually laid out. Change the page and the world follows.
 */

/** How to find an element's edges. */
export type Edge =
  /** The element's box, following rounded corners. */
  | "box"
  /** Where an SVG shape is actually painted, at any rotation. Shapes with gaps give one edge per layer. */
  | "fill"
  /** Every line of visible text inside the element, at the height of its capital letters. */
  | "text";

export type SurfaceRule = {
  /** CSS selector. For "text", the elements whose text is walkable. */
  select: string;
  edge: Edge;
  /** Only elements you can see the box of: a background, background image or top border. */
  painted?: boolean;
  /** "box" only: the bottom edge is walkable too. */
  bottom?: boolean;
  /** Has sides and an underside, like a block, instead of only a top to land on. Down still drops through them, like anything but the bottom of the page. */
  solid?: boolean;
  /**
   * Blocks the way near its top edge, where the character would walk into it, but can still be
   * jumped up through from below. Used for letters, so taller ones stop you until you hop up.
   */
  sides?: boolean;
  /**
   * "text" only: text whose capitals stand at least this fraction of the character's height gets
   * edges shaped like its actual letters, with gaps to fall through. Smaller text gets one flat edge per line.
   */
  letters?: number;
  /**
   * "fill" only: shapes with gaps down through them, such as an arc's separate bands, are frames
   * rather than blocks. Each band is a one-way platform: walked through and under, stood on along its top.
   */
  open?: boolean;
  /** Landing on it presses the nearest <button>, such as one of the tone bars. Never follows links. */
  onLand?: "press";
  /** Springs the character back up: 1.5 launches it one and a half times as high as a jump. */
  bounce?: number;
};

export type WorldSpec = {
  id: string;
  /**
   * Rules, in order. Each element is measured by the first box or fill rule that accepts it,
   * so put specific rules before general ones.
   */
  surfaces: SurfaceRule[];
  /** Doorways: pressing up in front of one presses it. They are never surfaces themselves. */
  portals: string;
};
