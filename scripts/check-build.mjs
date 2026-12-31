// Checks the finished build: internal links resolve, deployment files exist, and each
// page stays within its JavaScript budget. Run after npm run build.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

const root = "build/client";
const budgetKb = 130; // gzipped JavaScript loaded by any one page; see docs/performance.md
const problems = [];

const exists = (file) => stat(path.join(root, file)).then((info) => info.isFile(), () => false);
const pages = (await readdir(root, { recursive: true })).filter((file) => file.endsWith("index.html"));
const sizes = new Map();
let largest = 0;

for (const page of pages) {
  const html = await readFile(path.join(root, page), "utf8");
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const file = url.endsWith("/") ? `${url}index.html` : url;
    if (!(await exists(file))) problems.push(`${page} links to ${url}, which does not exist`);
  }
  if ((html.match(/<h1/g) ?? []).length !== 1) problems.push(`${page} should have exactly one main heading`);

  let total = 0;
  for (const script of new Set(html.match(/\/assets\/[\w.-]+\.js/g))) {
    if (!sizes.has(script)) sizes.set(script, gzipSync(await readFile(path.join(root, script))).length);
    total += sizes.get(script);
  }
  largest = Math.max(largest, total);
  if (total > budgetKb * 1024) problems.push(`${page} loads ${(total / 1024).toFixed(1)} KB of JavaScript`);
}

for (const file of ["404.html", ".nojekyll", "CNAME"]) {
  if (!(await exists(file))) problems.push(`${file} is missing`);
}
for (const file of await readdir(root, { recursive: true })) {
  const isText = /\.(html|js|css|data|txt|json)$/.test(file);
  if (file.includes("design-system") || (isText && (await readFile(path.join(root, file), "utf8")).includes("design-system"))) {
    problems.push(`${file} contains the design system page, which is for development only`);
  }
}
if (pages.length === 0) problems.push("No pages were built");

console.log(`${pages.length} pages; largest JavaScript load ${(largest / 1024).toFixed(1)} KB gzipped (budget ${budgetKb} KB)`);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
