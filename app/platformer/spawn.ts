import type { Tuning } from "./physics";
import { topAt, undersideAt, type Surface } from "./terrain";

/** The part of the page on screen, in page coordinates. */
export type View = { left: number; top: number; width: number; height: number };

/**
 * A random place to stand within view: on a real surface, with room for both feet,
 * nearly level, and not inside anything solid. Null if nothing in view will do.
 */
export function findSpawn(surfaces: Surface[], view: View, t: Tuning, random = Math.random): { x: number; y: number; surface: Surface } | null {
  const margin = Math.max(t.halfWidth * 3, view.width * 0.06);
  const xMin = view.left + margin;
  const xMax = view.left + view.width - margin;
  // Low enough to see the whole character, and clear of the very bottom of the screen.
  const yMin = view.top + Math.max(t.height * 1.6, view.height * 0.2);
  const yMax = view.top + view.height * 0.86;
  const solids = surfaces.filter((surface) => surface.undersides);
  const spots: { x: number; y: number; surface: Surface }[] = [];

  for (const surface of surfaces) {
    if (!surface.el || surface.spec.bounce) continue;
    if (surface.bottom + surface.dy < yMin || surface.top + surface.dy > yMax) continue;
    const from = Math.max(surface.left + surface.dx + t.halfWidth, xMin);
    const to = Math.min(surface.right + surface.dx - t.halfWidth, xMax);
    for (let x = from; x <= to; x += t.halfWidth * 2) {
      const y = topAt(surface, x);
      const left = topAt(surface, x - t.halfWidth);
      const right = topAt(surface, x + t.halfWidth);
      if (!(y >= yMin && y <= yMax) || !(Math.abs(left - right) <= t.stepUp)) continue;
      if (solids.some((solid) => solid !== surface && blocks(solid, x, y, t))) continue;
      spots.push({ x, y, surface });
    }
  }
  return spots.length ? spots[Math.floor(random() * spots.length)]! : null;
}

/** Whether a solid surface fills any of the space a character standing at (x, y) would take up. */
function blocks(solid: Surface, x: number, y: number, t: Tuning): boolean {
  for (const at of [x - t.halfWidth, x, x + t.halfWidth]) {
    const top = topAt(solid, at);
    if (top < y - 2 && undersideAt(solid, at) > y - t.height) return true;
  }
  return false;
}
