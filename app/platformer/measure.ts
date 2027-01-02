import { capHeight, letterEdges } from "./letters";
import { makeSurface, type Surface } from "./terrain";
import type { SurfaceRule, WorldSpec } from "./types";

/** A doorway, in page coordinates. */
export type Portal = { el: HTMLElement; left: number; right: number; top: number; bottom: number };

/** Everything read from the page. Coordinates are page coordinates, so scrolling doesn't change them. */
export type Measured = { surfaces: Surface[]; portals: Portal[] };

/** Never surfaces: the platformer's own layer, and anything that isn't shown. */
const ignored = ".platformer, .platformer-pad, script, style, noscript, template";

/** Reads the whole world from the page as it is laid out right now, for a character this many pixels tall. */
export function measureWorld(world: WorldSpec, characterHeight: number): Measured {
  const skip = `${ignored}, ${world.portals}`;
  const claimed = new Set<Element>();
  const surfaces: Surface[] = [];
  const shown = visibility();
  let backdrop: Backdrop | null = null;

  for (const rule of world.surfaces) {
    if (rule.edge === "text") {
      for (const root of document.querySelectorAll(rule.select)) surfaces.push(...textSurfaces(rule, root, skip, shown, characterHeight));
      continue;
    }
    for (const el of document.querySelectorAll(rule.select)) {
      if (claimed.has(el) || el.closest(skip) || (rule.painted && !painted(el))) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2 || !shown(el)) continue;
      claimed.add(el);
      const edges = rule.edge === "fill" && el instanceof SVGGeometryElement ? fillEdges(el, rect) : boxEdges(el, rect, rule.bottom);
      // A painted box's top edge is only there where it can be seen against what is above it.
      if (rule.painted && edges[0]) {
        backdrop ??= readBackdrop(skip, shown);
        hideBlended(edges[0], el, backdrop);
      }
      if (rule.open && edges.length > 1) for (const edge of edges) edge.oneWay = true;
      edges.forEach((edge, line) => {
        const surface = toSurface(rule, edge, el, line);
        if (surface) surfaces.push(surface);
      });
    }
  }

  // The bottom of the page, so nothing falls forever.
  const { scrollWidth, scrollHeight } = document.documentElement;
  surfaces.push(makeSurface({ select: "", edge: "box" }, 0, scrollWidth, [scrollHeight, scrollHeight])!);

  const portals = [...document.querySelectorAll<HTMLElement>(world.portals)].flatMap((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 ? [{ el, left: rect.left + scrollX, right: rect.right + scrollX, top: rect.top + scrollY, bottom: rect.bottom + scrollY }] : [];
  });
  return { surfaces, portals };
}

/** Edges at or above this height, in page coordinates, lie along the top of the page. */
const skyline = 1;

/** Viewport coordinates: the top edge at each sample, and for solid things where the paint below it ends. */
type EdgeSamples = { x0: number; step: number; tops: number[]; under?: number[]; oneWay?: boolean };

function toSurface(rule: SurfaceRule, edge: EdgeSamples, el: Element, line: number): Surface | null {
  // The top of the page is open sky, never a floor: edges lying along it are left out.
  if (edge.tops.every((y) => Number.isNaN(y) || y + scrollY <= skyline)) return null;
  // A box's bottom edge, or a band of an open shape, is only ever something to stand on, whatever the rule says.
  const spec = edge.oneWay ? { ...rule, solid: false, bounce: undefined, onLand: undefined } : rule;
  const under = spec.solid ? edge.under?.map((y) => y + scrollY) : undefined;
  const surface = makeSurface(spec, edge.x0 + scrollX, edge.step, edge.tops.map((y) => y + scrollY), el, line, under);
  if (surface && spec.onLand === "press") surface.presses = el.closest("button") ?? undefined;
  return surface;
}

/** Whether an element is rendered and not hidden, remembered for the length of one measurement. */
function visibility() {
  const known = new Map<Element, boolean>();
  return (el: Element) => {
    let shown = known.get(el);
    if (shown === undefined) {
      shown = !("checkVisibility" in el) || el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      known.set(el, shown);
    }
    return shown;
  };
}

/**
 * Everything painted with a flat background, in page coordinates and painting order (later over
 * earlier, children over parents), to tell what color shows at a point. Boxes with a background
 * image have no single color. Filled SVG shapes count too, tested against their painted outline.
 */
export type Backdrop = {
  page: string;
  boxes: { el: Element; left: number; top: number; right: number; bottom: number; color: string | null; contains?: (x: number, y: number) => boolean }[];
};

/** The color showing at a page point: the last painted box over it, else the page. Null where it is an image. */
export function colorAt(backdrop: Pick<Backdrop, "page"> & { boxes: Omit<Backdrop["boxes"][number], "el">[] }, x: number, y: number): string | null {
  let color: string | null = backdrop.page;
  for (const box of backdrop.boxes) {
    // Shapes test their own outline, so their box can be a pixel generous for rounding at its edges.
    const pad = box.contains ? 1 : 0;
    if (x < box.left - pad || x > box.right + pad || y < box.top - pad || y > box.bottom + pad) continue;
    const inside = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo + 0.5), hi - 0.5);
    if (!box.contains || box.contains(inside(x, box.left, box.right), inside(y, box.top, box.bottom))) color = box.color;
  }
  return color;
}

function readBackdrop(skip: string, shown: (el: Element) => boolean): Backdrop {
  const boxes: Backdrop["boxes"] = [];
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest(skip) || !shown(el)) continue;
    const style = getComputedStyle(el);
    if (el instanceof SVGGeometryElement) {
      const shape = readShape(el, style);
      if (shape) boxes.push(shape);
      continue;
    }
    const image = style.backgroundImage !== "none";
    if (!image && alpha(style.backgroundColor) <= 0.05) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    boxes.push({ el, left: rect.left + scrollX, top: rect.top + scrollY, right: rect.right + scrollX, bottom: rect.bottom + scrollY, color: image ? null : style.backgroundColor });
  }
  const body = getComputedStyle(document.body).backgroundColor;
  const page = alpha(body) > 0.05 ? body : getComputedStyle(document.documentElement).backgroundColor;
  return { page, boxes };
}

/** A filled SVG shape as a backdrop box, hit-tested against its actual outline. */
function readShape(el: SVGGeometryElement, style: CSSStyleDeclaration): Backdrop["boxes"][number] | null {
  if (!style.fill.startsWith("rgb") || alpha(style.fill) <= 0.05) return null;
  if (parseFloat(style.fillOpacity) <= 0.05 || parseFloat(style.opacity) <= 0.05) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  const toLocal = el.getScreenCTM()?.inverse();
  if (!toLocal) return null;
  const contains = (x: number, y: number) => {
    const p = new DOMPoint(x - scrollX, y - scrollY).matrixTransform(toLocal);
    try {
      return el.isPointInFill(p);
    } catch {
      return false;
    }
  };
  return { el, left: rect.left + scrollX, top: rect.top + scrollY, right: rect.right + scrollX, bottom: rect.bottom + scrollY, color: style.fill.replace(/^rgba\((\d+), (\d+), (\d+), 1\)$/, "rgb($1, $2, $3)"), contains };
}

/**
 * Leaves out the parts of a box's top edge that match what is painted just above them, such as a
 * yellow section starting right under a yellow header, or a layout container the same color as
 * the band it sits in. Those are structure, not something you can see to stand on.
 */
function hideBlended(edge: EdgeSamples, el: Element, backdrop: Backdrop) {
  const style = getComputedStyle(el);
  if (style.backgroundImage !== "none") return;
  const border = parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none" && alpha(style.borderTopColor) > 0.05;
  const own = border ? style.borderTopColor : style.backgroundColor;
  const left = edge.x0 + scrollX;
  const right = left + edge.step * (edge.tops.length - 1);
  const top = Math.min(...edge.tops.filter((y) => !Number.isNaN(y))) + scrollY;
  const bottom = Math.max(...edge.tops.filter((y) => !Number.isNaN(y))) + scrollY;
  // Only what could be just above this edge, and never the element itself or what is inside it.
  const nearby = backdrop.boxes.filter((box) => box.el !== el && !el.contains(box.el) && box.right >= left && box.left <= right && box.top <= bottom && box.bottom >= top - 2);
  edge.tops = edge.tops.map((y, i) => {
    if (Number.isNaN(y)) return y;
    return colorAt({ page: backdrop.page, boxes: nearby }, left + i * edge.step, y + scrollY - 1.5) === own ? NaN : y;
  });
}

/** Whether you can see the element's box: a background, a background image or a top border. */
function painted(el: Element): boolean {
  const style = getComputedStyle(el);
  if (style.backgroundImage !== "none" || alpha(style.backgroundColor) > 0.05) return true;
  return parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none" && alpha(style.borderTopColor) > 0.05;
}

/** The opacity of a computed color, such as "rgba(0, 0, 0, 0)" or "rgb(1 2 3 / 50%)". */
function alpha(color: string): number {
  if (color === "transparent") return 0;
  if (!color.includes("/") && !color.startsWith("rgba")) return 1;
  const match = color.match(/([\d.]+)(%?)\s*\)$/);
  return match ? parseFloat(match[1]!) / (match[2] ? 100 : 1) : 1;
}

/** The top of an element's box, following its rounded corners, and optionally its bottom too. */
function boxEdges(el: Element, rect: DOMRect, bottom = false): EdgeSamples[] {
  const style = getComputedStyle(el);
  const step = 3;
  const edge = (leftCorner: string, rightCorner: string, y: number, direction: 1 | -1): number[] => {
    const [leftX, leftY] = radius(leftCorner, rect);
    const [rightX, rightY] = radius(rightCorner, rect);
    const samples: number[] = [];
    for (let x = 0; x < rect.width + step; x += step) {
      const at = Math.min(x, rect.width);
      let inset = 0;
      if (at < leftX) inset = leftY * (1 - Math.sqrt(1 - ((leftX - at) / leftX) ** 2));
      else if (at > rect.width - rightX) inset = rightY * (1 - Math.sqrt(1 - ((at - rect.width + rightX) / rightX) ** 2));
      samples.push(y + inset * direction);
    }
    return samples;
  };
  const tops = edge(style.borderTopLeftRadius, style.borderTopRightRadius, rect.top, 1);
  const edges: EdgeSamples[] = [{ x0: rect.left, step, tops, under: tops.map(() => rect.bottom) }];
  if (bottom) edges.push({ x0: rect.left, step, tops: edge(style.borderBottomLeftRadius, style.borderBottomRightRadius, rect.bottom, -1), oneWay: true });
  return edges;
}

function radius(value: string, rect: DOMRect): [number, number] {
  const [h = "0", v = h] = value.split(" ");
  const read = (part: string, size: number) => (part.endsWith("%") ? (parseFloat(part) / 100) * size : parseFloat(part) || 0);
  return [Math.min(read(h, rect.width), rect.width / 2), Math.min(read(v, rect.height), rect.height)];
}

/**
 * Where an SVG shape is painted. The shape is drawn once onto a hidden canvas with the same
 * transform the page gives it, so rotation and odd shapes just work, then read column by column.
 * Each painted stretch down a column is a layer: an arc's bands, say, are each walkable.
 */
function fillEdges(el: SVGGeometryElement, shape: DOMRect): EdgeSamples[] {
  // Shapes may run past their <svg>, which hides the overflow, so read only what is inside it.
  const frame = el.ownerSVGElement?.getBoundingClientRect() ?? shape;
  const left = Math.max(shape.left, frame.left);
  const top = Math.max(shape.top, frame.top);
  const rect = new DOMRect(left, top, Math.min(shape.right, frame.right) - left, Math.min(shape.bottom, frame.bottom) - top);
  const ctm = el.getScreenCTM();
  const path = ctm && outline(el);
  const width = Math.floor(rect.width);
  const height = Math.floor(rect.height);
  if (!path || width < 1 || height < 1) return [];
  paint ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!paint) return [];
  paint.canvas.width = Math.max(paint.canvas.width, width);
  paint.canvas.height = Math.max(paint.canvas.height, height);
  paint.setTransform(1, 0, 0, 1, 0, 0);
  paint.clearRect(0, 0, width, height);
  paint.setTransform(ctm.a, ctm.b, ctm.c, ctm.d, ctm.e - rect.left, ctm.f - rect.top);
  paint.fill(path, getComputedStyle(el).fillRule === "evenodd" ? "evenodd" : "nonzero");
  const alphaAt = paint.getImageData(0, 0, width, height).data;
  const filled = (x: number, y: number) => alphaAt[(y * width + x) * 4 + 3]! > 127;

  const step = 3;
  const layers: { tops: number[]; under: number[] }[] = [];
  const columns = Math.ceil(rect.width / step) + 1;
  for (let i = 0; i < columns; i++) {
    const column = Math.min(Math.round(i * step), width - 1);
    let layer = 0;
    for (let y = 0; y < height; y++) {
      if (!filled(column, y)) continue;
      const start = y;
      while (y < height && filled(column, y)) y++;
      // Slivers a couple of pixels thin aren't worth standing on.
      if (y - start < 3) continue;
      layers[layer] ??= { tops: Array<number>(columns).fill(NaN), under: Array<number>(columns).fill(NaN) };
      layers[layer]!.tops[i] = rect.top + start;
      layers[layer]!.under[i] = rect.top + y;
      layer++;
    }
  }
  return layers.map(({ tops, under }) => ({ x0: rect.left, step, tops, under }));
}

let paint: CanvasRenderingContext2D | null = null;

/** The outline of an SVG shape in its own units, ready to draw. */
function outline(el: SVGGeometryElement): Path2D | null {
  const path = new Path2D();
  if (el instanceof SVGPathElement) return new Path2D(el.getAttribute("d") ?? "");
  if (el instanceof SVGCircleElement) path.arc(el.cx.baseVal.value, el.cy.baseVal.value, el.r.baseVal.value, 0, Math.PI * 2);
  else if (el instanceof SVGEllipseElement) path.ellipse(el.cx.baseVal.value, el.cy.baseVal.value, el.rx.baseVal.value, el.ry.baseVal.value, 0, 0, Math.PI * 2);
  else if (el instanceof SVGRectElement) path.rect(el.x.baseVal.value, el.y.baseVal.value, el.width.baseVal.value, el.height.baseVal.value);
  else if (el instanceof SVGPolygonElement) {
    const points = [...el.points];
    points.forEach(({ x, y }, i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
  } else return null;
  return path;
}

/**
 * Edges for every visible piece of text inside root: shaped like the letters for text large
 * enough to walk over letter by letter, otherwise one flat edge per line at the top of its capitals.
 */
function textSurfaces(rule: SurfaceRule, root: Element, skip: string, shown: (el: Element) => boolean, characterHeight: number): Surface[] {
  const surfaces: Surface[] = [];
  const range = document.createRange();
  const lines = new Map<Element, number>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent || !node.data.trim() || parent.closest(skip) || !shown(parent)) continue;
    const style = getComputedStyle(parent);
    if (rule.letters && capHeight(style) >= rule.letters * characterHeight) {
      for (const { x0, step, tops } of letterEdges(node, style, range)) {
        const line = lines.get(parent) ?? 0;
        lines.set(parent, line + 1);
        const surface = makeSurface({ ...rule, sides: true }, x0 + scrollX, step, tops.map((y) => y + scrollY), parent, line);
        if (surface) surfaces.push(surface);
      }
      continue;
    }
    range.selectNodeContents(node);
    const cap = capOffset(parent);
    for (const { left, right, top } of lineBoxes(range.getClientRects())) {
      const count = Math.max(2, Math.ceil((right - left) / 4) + 1);
      const line = lines.get(parent) ?? 0;
      lines.set(parent, line + 1);
      const surface = makeSurface(rule, left + scrollX, (right - left) / (count - 1), Array<number>(count).fill(top + cap + scrollY), parent, line);
      if (surface) surfaces.push(surface);
    }
  }
  return surfaces;
}

/** Joins the pieces of a text range into one box per line. */
function lineBoxes(rects: DOMRectList) {
  const lines: { left: number; right: number; top: number }[] = [];
  for (const rect of rects) {
    if (rect.width < 2 || rect.height < 2 || rect.right < 0) continue;
    const line = lines.find((candidate) => Math.abs(candidate.top - rect.top) < rect.height * 0.5);
    if (line) {
      line.left = Math.min(line.left, rect.left);
      line.right = Math.max(line.right, rect.right);
    } else lines.push({ left: rect.left, right: rect.right, top: rect.top });
  }
  return lines;
}

let canvas: CanvasRenderingContext2D | null = null;
const caps = new Map<string, number>();

/** Distance from the top of a line of text to the top of its capitals, measured in this font. */
function capOffset(el: Element): number {
  const style = getComputedStyle(el);
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const known = caps.get(font);
  if (known !== undefined) return known;
  canvas ??= document.createElement("canvas").getContext("2d");
  let offset = parseFloat(style.fontSize) * 0.18;
  if (canvas) {
    canvas.font = font;
    const metrics = canvas.measureText("H");
    if (metrics.fontBoundingBoxAscent) offset = metrics.fontBoundingBoxAscent - metrics.actualBoundingBoxAscent;
  }
  caps.set(font, offset);
  return offset;
}
