// Makes web-sized copies of an original image and records its size.
// Usage: npm run import-image -- <original> <folder>/<name>
//   e.g. npm run import-image -- source-material/photos/IMG_1.jpg photos/park-jam
// Location and camera details in the original are not copied.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const [original, id] = process.argv.slice(2);
if (!original || !/^(photos|flyers)\/[a-z0-9-]+$/.test(id ?? "")) {
  console.error("Usage: npm run import-image -- <original> photos/<name>   (or flyers/<name>)");
  process.exit(1);
}

const upright = await sharp(original).rotate().toBuffer({ resolveWithObject: true });
const { width: fullWidth, height: fullHeight } = upright.info;
const width = Math.min(1920, fullWidth);
const widths = [480, 960, 1440, 1920].filter((size) => size < width).concat(width);

await mkdir(path.join("public/images", path.dirname(id)), { recursive: true });
for (const size of widths) {
  const { size: bytes } = await sharp(upright.data).resize(size).webp({ quality: 74 }).toFile(`public/images/${id}-${size}.webp`);
  console.log(`${id}-${size}.webp  ${Math.round(bytes / 1024)} KB`);
}

const manifestFile = "content/image-sizes.json";
const manifest = JSON.parse(await readFile(manifestFile, "utf8").catch(() => "{}"));
manifest[id] = { width, height: Math.round((fullHeight * width) / fullWidth), widths };
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);
