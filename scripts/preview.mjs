// Serves build/client the way GitHub Pages does: adds missing trailing slashes, and
// answers unknown addresses with 404.html. Usage: npm run preview [-- port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("build/client");
const port = Number(process.argv[2] ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".json": "application/json",
};

createServer(async (request, response) => {
  const { pathname, search } = new URL(request.url, "http://localhost");
  let file;
  try {
    file = path.join(root, decodeURIComponent(pathname));
  } catch {
    response.writeHead(400).end();
    return;
  }
  const info = file.startsWith(root) ? await stat(file).catch(() => null) : null;
  if (info?.isDirectory()) {
    if (!pathname.endsWith("/")) {
      response.writeHead(301, { Location: `${pathname}/${search}` }).end();
      return;
    }
    file = path.join(file, "index.html");
  }
  const body = await readFile(file).catch(() => null);
  if (body) {
    response.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" }).end(body);
  } else {
    response.writeHead(404, { "Content-Type": types[".html"] }).end(await readFile(path.join(root, "404.html")));
  }
}).listen(port, "127.0.0.1", () => console.log(`Previewing the production build at http://localhost:${port}/`));
