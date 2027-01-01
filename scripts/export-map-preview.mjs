// Photographs our real map for the homepage, which shows a picture instead of loading the map.
// Usage: npm run export-map-preview. Needs Google Chrome (or set CHROME to another Chromium browser)
// and an internet connection. Run it after changing the map's places, markers or basemap.
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { createServer, runnerImport } from "vite";

/**
 * The two pictures. Phones get a closer, taller one, so markers stay a readable size.
 * `size` is in page pixels, and `widths` are the files saved, in real pixels.
 */
const previews = [
  { name: "wide", size: [1360, 620], sharpness: 2, zoom: 11.65, center: [-122.64, 45.527], widths: [960, 1440, 2040, 2720] },
  { name: "tall", size: [480, 520], sharpness: 2.5, zoom: 11.3, center: [-122.668, 45.527], widths: [480, 800, 1200] },
];

const chrome = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((file) => file && existsSync(file));
if (!chrome) {
  console.error("Google Chrome was not found. Install it, or set CHROME to the path of another Chromium browser.");
  process.exit(1);
}

const { module: { getMusicMap } } = await runnerImport("./app/data/index.server.ts");
const { categories, locations } = await getMusicMap();

// A small server of its own, so this works whether or not `npm run dev` is running.
const server = await createServer({
  configFile: false, cacheDir: "node_modules/.vite-map-preview", logLevel: "error",
  server: { port: 0, host: "127.0.0.1", hmr: false }, appType: "custom",
  plugins: [{
    name: "map-preview-page",
    configureServer: ({ middlewares }) => void middlewares.use((request, response, next) => {
      if (request.url !== "/") return next();
      response.setHeader("Content-Type", "text/html");
      response.end('<!doctype html><style>body{margin:0}#map{width:100vw;height:100vh}</style><div id="map"></div>');
    }),
  }],
});
await server.listen();
const address = `http://127.0.0.1:${server.httpServer.address().port}/`;

const profile = await mkdtemp(path.join(tmpdir(), "map-preview-"));
const browser = spawn(chrome, [
  "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run", "--hide-scrollbars",
  `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
// Watched from the start, because the browser might quit or fail to open before we finish.
const closed = new Promise((resolve) => browser.once("exit", resolve).once("error", resolve));

try {
  await within(90, photograph());
} catch (error) {
  console.error(`The preview was not updated. ${error.message}`);
  process.exitCode = 1;
} finally {
  browser.kill();
  await closed;
  await server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

async function photograph() {
  const send = await connect();
  const shots = [];
  for (const { name, size: [width, height], sharpness, zoom, center } of previews) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: sharpness, mobile: false });
    await send("Page.navigate", { url: address });
    // The address changes before the page is ready, so wait for its map element.
    const expression = `(async () => {
      while (!document.querySelector("#map")) await new Promise((done) => setTimeout(done, 50));
      const { drawPreview } = await import("/app/dev/map-preview.ts");
      return drawPreview(${JSON.stringify({ center, zoom })}, ${JSON.stringify(categories)}, ${JSON.stringify(locations)});
    })()`;
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    shots.push({ name, image: Buffer.from(data, "base64"), places: result.value });
  }

  // Saved only once both have worked, so a failure never leaves a mixed pair.
  await mkdir("public/images/map", { recursive: true });
  const manifestFile = "content/image-sizes.json";
  const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
  for (const { name, image, places } of shots) {
    const { widths, size, sharpness } = previews.find((preview) => preview.name === name);
    for (const width of widths) {
      const file = `public/images/map/preview-${name}-${width}.webp`;
      const { size: bytes } = await sharp(image).resize(width).webp({ quality: 82, smartSubsample: true }).toFile(file);
      console.log(`${file}  ${Math.round(bytes / 1024)} KB`);
    }
    manifest[`map/preview-${name}`] = { width: size[0] * sharpness, height: size[1] * sharpness, widths };
    console.log(`  ${places} of ${locations.length} places in view`);
  }
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);
}

/** Connects to the browser's first tab and returns a function that sends it commands. */
async function connect() {
  const port = await new Promise((resolve, reject) => {
    let output = "";
    browser.stderr.on("data", (chunk) => {
      output += chunk;
      const found = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(output);
      if (found) resolve(found[1]);
    });
    browser.once("error", reject);
    browser.once("exit", () => reject(new Error("The browser closed early.")));
  });
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const socket = new WebSocket(tabs.find(({ type }) => type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  const waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const reply = waiting.get(message.id);
    if (!reply) return;
    waiting.delete(message.id);
    if (message.error) reply.reject(new Error(message.error.message));
    else reply.resolve(message.result);
  };
  return (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

function within(seconds, work) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`The map took longer than ${seconds} seconds. Check your connection and try again.`)), seconds * 1000);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
