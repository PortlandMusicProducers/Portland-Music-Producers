import { palette } from "./palette";

/** `icon` is SVG on a 24 by 24 grid. Lines and `currentColor` fills take on `iconColor`. */
export type CategoryStyle = { color: string; iconColor: string; icon: string };

const lines = (path: string) => `<path d="${path}"/>`;
const solid = (path: string) => `<path d="${path}" fill="currentColor" stroke="none"/>`;
/** A shape that fades out along the given line. */
const beam = (id: string, path: string, line: string) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${line}><stop stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".2"/></linearGradient>` +
  `<path d="${path}" fill="url(#${id})" stroke="none"/>`;

const { ink, paper, yellow, red, blue, pink, mint } = palette;
const white = "#ffffff";

const styles: Record<string, CategoryStyle> = {
  // Two spotlights crossing over a stage. Drawn for this site, to the proportions of our reference image.
  "live-music-venues": {
    color: "#a035c4", iconColor: white,
    icon:
      beam("beam-left", "M2.4 6.9L4.2 5.7L18.05 17.1H5.95z", "x1='3' y1='6' x2='11' y2='16'") +
      beam("beam-right", "M21.6 6.9L19.8 5.7L5.95 17.1H18.05z", "x1='21' y1='6' x2='13' y2='16'") +
      solid("M12 12.1L18.05 17.1H5.95z") +
      solid("M.7 4.8a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M20.1 4.8a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0") +
      solid("M2.9 17.9h18.2l2.1 2.5v.4H.8v-.4z"),
  },
  // Handheld microphone: "karaoke" from Maki by Mapbox (CC0), without its switch and with our own cable
  "open-mics": {
    color: "#d83b32", iconColor: white,
    icon:
      `<g transform="translate(.6 .1) scale(1.52)">` +
      solid("M12.1 2.952a2.988 2.988 0 0 0-5.11 1.965l3.142 3.142A2.988 2.988 0 0 0 12.1 2.952m-7.428 5.3L2.55 10.377a1 1 0 0 0 0 1.414l.707.707a1 1 0 0 0 1.414 0l2.121-2.121l2.122-2.122l-2.121-2.121Z") +
      `<path stroke-width="1" d="M2.9 12.1c-1 1.6.8 2.9 2.2 1.5l2.4-2.3c1.9-1.7 4.7-.6 4.7 2v.9"/></g>`,
  },
  // Faders
  "recording-studios": { color: yellow, iconColor: ink, icon: lines("M6 3.5v17M12 3.5v17M18 3.5v17M3.5 15h5M9.5 8h5M15.5 13h5") },
  // Drum
  "rehearsal-spaces": { color: "#ff8a1f", iconColor: ink, icon: lines("M4 10a8 3 0 1 0 16 0 8 3 0 1 0-16 0v7a8 3 0 0 0 16 0v-7M14 8.5l6-5.5") },
  // Storefront: "store" from Google's Material Symbols (Apache 2.0), unchanged
  "instrument-stores": {
    color: "#087f42", iconColor: white,
    icon:
      `<g transform="translate(12 12) scale(.028) translate(-480 480)">` +
      solid("M160-720v-80h640v80H160Zm0 560v-240h-40v-80l40-200h640l40 200v80h-40v240h-80v-240H560v240H160Zm80-80h240v-160H240v160Z") +
      `</g>`,
  },
  // Record
  "record-stores": { color: ink, iconColor: paper, icon: lines("M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 12h.01") },
  // Mortarboard
  "music-school": { color: "#8fd3ff", iconColor: ink, icon: lines("M2 9.5l10-4.5 10 4.5-10 4.5zM6 11.5v5c3 2.5 9 2.5 12 0v-5") },
  // Open book
  "community-centers-libraries": { color: "#b79cff", iconColor: ink, icon: lines("M12 6.5C9 4.5 6 4.5 3 5.5v13c3-1 6-1 9 1 3-2 6-2 9-1v-13c-3-1-6-1-9 1zM12 6.5v13") },
  // Cup
  "coffee-shop": { color: mint, iconColor: ink, icon: lines("M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.5h1.5a2 2 0 0 1 0 5H16.5M8 3v3M13 3v3") },
};

/** Used by "Other", and by any new category until it gets a style here. */
const fallback: CategoryStyle = { color: paper, iconColor: ink, icon: lines("M12 3.5v17M4.6 7.75l14.8 8.5M4.6 16.25l14.8-8.5") };

export const categoryStyle = (id: string): CategoryStyle => styles[id] ?? fallback;

/**
 * A complete marker as SVG, shared by the map, the filters and the list so they always match.
 * It is drawn on a 36 by 36 grid, and `outline` is measured on that grid.
 */
export function markerSvg(categoryId: string, size = 32, outline = 2): string {
  const { color, iconColor, icon } = categoryStyle(categoryId);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36">` +
    `<circle cx="18" cy="18" r="${18 - outline / 2}" fill="${color}" stroke="${palette.ink}" stroke-width="${outline}"/>` +
    `<g transform="translate(7.5 7.5) scale(.875)" color="${iconColor}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${icon}</g></svg>`
  );
}
