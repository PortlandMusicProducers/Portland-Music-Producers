// Saves every map marker as a 128 by 128 transparent PNG and an SVG master, for use outside the site.
// Usage: npm run export-map-icons. Edit the icons in app/map/categoryStyles.ts, not the exported files.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { runnerImport } from "vite";
import { parse } from "yaml";

const { module: { markerSvg } } = await runnerImport("./app/map/categoryStyles.ts");
const { module: { markerSettings } } = await runnerImport("./app/map/markers.ts");
const folder = "design/map-icons";
const size = 128;
const outline = (markerSettings.outline * 36) / markerSettings.diameter;

await mkdir(folder, { recursive: true });
const categories = parse(await readFile("content/map/categories.yml", "utf8"));
for (const { id } of categories) {
  const svg = markerSvg(id, size, outline);
  await writeFile(`${folder}/${id}.svg`, `${svg}\n`);
  await sharp(Buffer.from(svg)).png().toFile(`${folder}/${id}.png`);
}
console.log(`Saved ${categories.length} icons in ${folder}/`);
