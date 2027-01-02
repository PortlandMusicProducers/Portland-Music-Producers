/**
 * Edges shaped like real letters. Each letter's outline is drawn once in the page's own font,
 * read column by column into a simple top profile, and cached. Laying out a line then only
 * places cached profiles where the browser actually put each letter, so the edges follow the
 * font, the text and the responsive layout without redrawing anything.
 */

/** A letter's top edge in em units from the top of the line box, at evenly spaced columns across its advance. NaN where it has no ink. */
type Profile = Float32Array;

const renderSize = 100;
const columns = 48;
const profiles = new Map<string, Profile>();
let canvas: CanvasRenderingContext2D | null = null;

const stretches: [number, string][] = [
  [50, "ultra-condensed"], [62.5, "extra-condensed"], [75, "condensed"], [87.5, "semi-condensed"], [100, "normal"],
  [112.5, "semi-expanded"], [125, "expanded"], [150, "extra-expanded"], [200, "ultra-expanded"],
];

/** Canvas only knows named widths, so take the nearest; the letter is then fitted to its real width anyway. */
function stretchName(value: string): string {
  const percent = value.endsWith("%") ? parseFloat(value) : (stretches.find(([, name]) => name === value)?.[0] ?? 100);
  return stretches.reduce((best, next) => (Math.abs(next[0] - percent) < Math.abs(best[0] - percent) ? next : best))[1];
}

function profile(letter: string, style: CSSStyleDeclaration): Profile | null {
  const stretch = stretchName(style.fontStretch);
  const key = `${style.fontStyle} ${style.fontWeight} ${stretch} ${style.fontFamily} ${letter}`;
  const known = profiles.get(key);
  if (known) return known;
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!canvas) return null;
  const c = canvas;
  c.font = `${style.fontStyle} ${style.fontWeight} ${renderSize}px ${style.fontFamily}`;
  if ("fontStretch" in c) (c as { fontStretch: string }).fontStretch = stretch;
  const metrics = c.measureText(letter);
  const ascent = metrics.fontBoundingBoxAscent || renderSize * 0.9;
  const advance = Math.max(1, metrics.width);
  const pad = Math.ceil(renderSize * 0.1);
  const width = Math.ceil(advance) + pad * 2;
  const height = Math.ceil(ascent + (metrics.fontBoundingBoxDescent || renderSize * 0.3)) + pad * 2;
  c.canvas.width = Math.max(c.canvas.width, width);
  c.canvas.height = Math.max(c.canvas.height, height);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, width, height);
  c.font = `${style.fontStyle} ${style.fontWeight} ${renderSize}px ${style.fontFamily}`;
  if ("fontStretch" in c) (c as { fontStretch: string }).fontStretch = stretch;
  c.textBaseline = "alphabetic";
  c.fillStyle = "#000";
  c.fillText(letter, pad, pad + ascent);
  const alpha = c.getImageData(0, 0, width, height).data;

  const tops = new Float32Array(columns).fill(NaN);
  for (let i = 0; i < columns; i++) {
    const x = pad + Math.min(Math.round(((i + 0.5) / columns) * advance), Math.ceil(advance) - 1);
    for (let y = 0; y < height; y++) {
      if (alpha[(y * width + x) * 4 + 3]! > 127) {
        tops[i] = (y - pad) / renderSize;
        break;
      }
    }
  }
  profiles.set(key, tops);
  return tops;
}

export type LetterLine = { x0: number; step: number; tops: number[]; top: number };

/**
 * Letter-shaped edges for one text node, one per line, in viewport coordinates.
 * Each letter's cached profile is stretched to fit the width the browser gave it.
 */
export function letterEdges(node: Text, style: CSSStyleDeclaration, range: Range): LetterLine[] {
  const fontSize = parseFloat(style.fontSize);
  const spacing = parseFloat(style.letterSpacing) || 0;
  const step = 2;
  const placed: { left: number; width: number; top: number; shape: Profile }[] = [];
  for (const match of node.data.matchAll(/\S/gu)) {
    const shape = profile(match[0], style);
    if (!shape) continue;
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const rect = range.getClientRects()[0];
    if (!rect || rect.width < 1 || rect.right < 0) continue;
    // Letter spacing is space after the letter, not part of its shape.
    placed.push({ left: rect.left, width: Math.max(1, rect.width - spacing), top: rect.top, shape });
  }

  const lines: LetterLine[] = [];
  for (const letter of placed) {
    let line = lines.find((candidate) => Math.abs(candidate.top - letter.top) < fontSize * 0.5);
    if (!line) {
      line = { x0: letter.left, step, tops: [], top: letter.top };
      lines.push(line);
    }
    // Grow the line leftward if needed, keeping samples aligned.
    if (letter.left < line.x0) {
      const extra = Math.ceil((line.x0 - letter.left) / step);
      line.tops.unshift(...Array<number>(extra).fill(NaN));
      line.x0 -= extra * step;
    }
    const first = Math.ceil((letter.left - line.x0) / step);
    const last = Math.floor((letter.left + letter.width - line.x0) / step);
    for (let i = first; i <= last; i++) {
      const along = (line.x0 + i * step - letter.left) / letter.width;
      const em = letter.shape[Math.min(columns - 1, Math.max(0, Math.floor(along * columns)))]!;
      while (line.tops.length <= i) line.tops.push(NaN);
      if (Number.isNaN(em)) continue;
      const y = letter.top + em * fontSize;
      if (!(line.tops[i]! <= y)) line.tops[i] = y;
    }
  }
  return lines.filter((line) => line.tops.length > 1);
}

/** How tall this text's capitals stand, in pixels. */
export function capHeight(style: CSSStyleDeclaration): number {
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const fontSize = parseFloat(style.fontSize);
  if (!canvas) return fontSize * 0.7;
  canvas.font = `${style.fontStyle} ${style.fontWeight} ${renderSize}px ${style.fontFamily}`;
  return (canvas.measureText("H").actualBoundingBoxAscent / renderSize) * fontSize;
}
