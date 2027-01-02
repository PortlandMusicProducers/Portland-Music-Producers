/**
 * How a visitor's character looks. Plain data naming colors, so it can later be saved to an
 * account, chosen by the visitor, or shown to other visitors. Clothes and headphones come from
 * the site palette; skin and hair from their own ranges.
 */
export type Appearance = {
  headphones: PaletteColor;
  cushions: PaletteColor;
  shirt: PaletteColor;
  trousers: PaletteColor;
  skin: Skin;
  hair: Hair;
};

const palette = ["red", "blue", "pink", "mint", "yellow", "paper", "ink"] as const;
export type PaletteColor = (typeof palette)[number];

export const skins = { s1: "#f7d7bf", s2: "#eab896", s3: "#cf9469", s4: "#a86b45", s5: "#7a4a2e", s6: "#4f3020" } as const;
export const hairs = { black: "#1d1a17", brown: "#5a3722", auburn: "#9c4a23", blond: "#e0b45c", grey: "#b8b2a8", pink: "#ff9dcb", blue: "#1f40d8" } as const;
export type Skin = keyof typeof skins;
export type Hair = keyof typeof hairs;

const bright = ["red", "blue", "pink", "mint", "yellow"] as const;

/** A random look, with headphones, shirt and trousers that stand apart from one another. */
export function randomAppearance(random = Math.random): Appearance {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  const shirt = pick(bright);
  const headphones = pick(palette.filter((color) => color !== shirt && color !== "ink"));
  const cushions = pick(palette.filter((color) => color !== headphones));
  const trousers = pick(bright.filter((color) => color !== shirt));
  return { headphones, cushions, shirt, trousers, skin: pick(Object.keys(skins) as Skin[]), hair: pick(Object.keys(hairs) as Hair[]) };
}

export function isAppearance(value: unknown): value is Appearance {
  const look = (value ?? {}) as Partial<Record<keyof Appearance, unknown>>;
  const inPalette = (color: unknown) => palette.includes(color as PaletteColor);
  return (
    inPalette(look.headphones) && inPalette(look.cushions) && inPalette(look.shirt) && inPalette(look.trousers) &&
    look.headphones !== look.cushions && typeof look.skin === "string" && look.skin in skins && typeof look.hair === "string" && look.hair in hairs
  );
}

/** Real colors to draw with. Palette names are read from the page's own CSS, so they always match the site. */
export type Colors = { ink: string; paper: string; headphones: string; cushions: string; shirt: string; trousers: string; skin: string; hair: string; blush: string };

export function colorsFor(look: Appearance, fromPalette: (name: PaletteColor) => string): Colors {
  return {
    ink: fromPalette("ink"),
    paper: fromPalette("paper"),
    headphones: fromPalette(look.headphones),
    cushions: fromPalette(look.cushions),
    shirt: fromPalette(look.shirt),
    trousers: fromPalette(look.trousers),
    skin: skins[look.skin],
    hair: hairs[look.hair],
    blush: fromPalette("pink"),
  };
}
