// How each challenge block looks. Chosen from its slug, so nobody has to pick colors
// and a challenge keeps its look wherever it appears.
import type { Color, ShapeName } from "../composition/types";

export type Look = { color: Color; accent: Color; shape: ShapeName; stretch: 68 | 100 | 122 };

const accents = {
  yellow: ["red", "blue", "pink"],
  red: ["yellow", "pink", "ink"],
  blue: ["pink", "yellow", "mint"],
  pink: ["red", "blue", "yellow"],
  mint: ["blue", "yellow", "ink"],
} satisfies Partial<Record<Color, Color[]>>;
const colors = Object.keys(accents) as (keyof typeof accents)[];
const shapes: ShapeName[] = ["disc", "stripes", "arc", "steps", "half"];
const stretches: Look["stretch"][] = [100, 122, 68];

function hash(text: string): number {
  let value = 2166136261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  return (value ^ (value >>> 13)) >>> 0;
}

/** A look for each challenge. Any three in a row get different colors, and neighbors different shapes. */
export function chooseLooks(slugs: string[]): Map<string, Look> {
  const looks: Look[] = [];
  for (const slug of slugs) {
    const seed = hash(slug);
    const recent = looks.slice(-2);
    const next = <T,>(options: readonly T[], from: number, taken: T[]): T => {
      const order = options.map((_, i) => options[(from + i) % options.length]!);
      return order.find((option) => !taken.includes(option)) ?? order[0]!;
    };
    const color = next(colors, seed, recent.map((look) => look.color as keyof typeof accents));
    looks.push({
      color,
      accent: accents[color][(seed >>> 4) % 3]!,
      shape: next(shapes, seed >>> 8, recent.slice(-1).map((look) => look.shape)),
      stretch: stretches[(seed >>> 12) % 3]!,
    });
  }
  return new Map(slugs.map((slug, i) => [slug, looks[i]!]));
}
