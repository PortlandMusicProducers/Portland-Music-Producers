import type { SurfaceRule } from "./types";

/**
 * One walkable edge, sampled from the page. Every surface is one-way: the character can jump up
 * through it from below and land on top. Plain numbers only, so physics can be tested without a page.
 */
export type Surface = {
  spec: SurfaceRule;
  /** The element it came from. Absent for the floor. */
  el?: Element;
  /** Tells apart several edges from one element: lines of text, layers of a shape, a box's bottom. */
  line: number;
  /** Page x of the first sample, when it was measured. */
  x0: number;
  /** Distance between samples, in pixels. */
  step: number;
  /** Page y of the top edge at each sample, NaN where nothing is painted. */
  tops: Float32Array;
  /** For solid surfaces, page y of the underside below each top. */
  undersides?: Float32Array;
  /** For surfaces that press something when landed on: the button to press. Kept here because the drawing inside it may be replaced. */
  presses?: HTMLElement;
  /** Bounds when measured, for skipping surfaces that are nowhere near. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The lowest underside, for solid surfaces. */
  base: number;
  /** Movement since it was measured, for artwork that drifts as the page scrolls. */
  dx: number;
  dy: number;
  /** Movement during the last frame, which carries a character standing on it. */
  ddx: number;
  ddy: number;
};

export function makeSurface(
  spec: SurfaceRule, x0: number, step: number, tops: ArrayLike<number>, el?: Element, line = 0, undersides?: ArrayLike<number>,
): Surface | null {
  let top = Infinity;
  let bottom = -Infinity;
  for (let i = 0; i < tops.length; i++) {
    const y = tops[i]!;
    if (Number.isNaN(y)) continue;
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (top === Infinity) return null;
  const samples = Float32Array.from(tops);
  const under = undersides && Float32Array.from(undersides);
  const base = under ? Math.max(...under.filter((y) => !Number.isNaN(y))) : bottom;
  return {
    spec, el, line, x0, step, tops: samples, undersides: under,
    left: x0, right: x0 + step * (samples.length - 1), top, bottom, base, dx: 0, dy: 0, ddx: 0, ddy: 0,
  };
}

/** The underside of a solid surface at page x, or NaN. */
export function undersideAt(surface: Surface, x: number): number {
  if (!surface.undersides) return NaN;
  const i = Math.round((x - surface.dx - surface.x0) / surface.step);
  if (i < 0 || i >= surface.undersides.length) return NaN;
  return surface.undersides[i]! + surface.dy;
}

/** The top edge at page x, or NaN where the surface has nothing. */
export function topAt(surface: Surface, x: number): number {
  const u = (x - surface.dx - surface.x0) / surface.step;
  const last = surface.tops.length - 1;
  if (u < 0 || u > last) return NaN;
  const i = Math.min(Math.floor(u), last);
  const a = surface.tops[i]!;
  const b = surface.tops[Math.min(i + 1, last)]!;
  const f = u - i;
  if (Number.isNaN(a) || Number.isNaN(b)) return (f < 0.5 ? a : b) + surface.dy;
  return a + (b - a) * f + surface.dy;
}

export type Hit = { y: number; surface: Surface };

/** How steeply the edge rises or falls at page x, as height per width, looking to whichever sides it continues. */
export function slopeAt(surface: Surface, x: number): number {
  const d = surface.step;
  const here = topAt(surface, x);
  const slopes = [topAt(surface, x - d), topAt(surface, x + d)].filter((y) => !Number.isNaN(y)).map((y) => Math.abs(y - here) / d);
  return Number.isNaN(here) || slopes.length === 0 ? 0 : Math.max(...slopes);
}

/** The highest top edge between yMin and yMax under any of the xs, of those accepted. */
export function highest(surfaces: Surface[], xs: number[], yMin: number, yMax: number, accept?: (surface: Surface, x: number, y: number) => boolean): Hit | null {
  let best: Hit | null = null;
  const xLow = Math.min(...xs);
  const xHigh = Math.max(...xs);
  for (const surface of surfaces) {
    if (xHigh < surface.left + surface.dx || xLow > surface.right + surface.dx) continue;
    if (yMax < surface.top + surface.dy || yMin > surface.bottom + surface.dy) continue;
    for (const x of xs) {
      const y = topAt(surface, x);
      if (y >= yMin && y <= yMax && (!best || y < best.y) && (!accept || accept(surface, x, y))) best = { y, surface };
    }
  }
  return best;
}
