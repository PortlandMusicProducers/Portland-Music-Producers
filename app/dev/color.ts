/** Color sums for the design system page: how alike two colors look, and how readable they are together. */

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

/** "#FFF" becomes "#ffffff". */
export function fullHex(hex: string): string {
  const digits = hex.slice(1).toLowerCase();
  return `#${digits.length < 6 ? [...digits].map((digit) => digit + digit).join("") : digits}`;
}

/** WCAG contrast ratio, from 1 to 21. Body text needs 4.5, large text and icons need 3. */
export function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, blue] = channels(hex).map(linear) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue + 0.05;
  };
  const [one, two] = [light(a), light(b)];
  return Math.max(one, two) / Math.min(one, two);
}

/** Distance in OKLab, times 100. Around 2 is just noticeable side by side. */
export function difference(a: string, b: string): number {
  const lab = (hex: string) => {
    const [r, g, blue] = channels(hex).map(linear) as [number, number, number];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * blue);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * blue);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * blue);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ] as [number, number, number];
  };
  const [one, two] = [lab(a), lab(b)];
  return 100 * Math.hypot(one[0] - two[0], one[1] - two[1], one[2] - two[2]);
}
