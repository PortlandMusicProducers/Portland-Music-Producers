// Reads and validates the files in content/. Only index.server.ts should import this.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
import { parse } from "yaml";
import { z } from "zod";

const contentDir = path.resolve("content");

// Blank YAML values arrive as null; treat them as missing.
const optional = <T extends z.ZodType>(schema: T) => schema.nullish().transform((value) => value ?? undefined);

const text = z.string().min(1);
const date = z.iso.date("Write dates like 2027-01-20");
const webUrl = z.url({ protocol: /^https?$/, error: "Use a full web address starting with https://" });
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase words and hyphens");
const imageId = z.string().regex(/^(photos|flyers)\/[a-z0-9-]+$/, "Use the name given to import-image, like flyers/my-event");

// Unknown fields are errors, so internal notes such as votes or XP can't be published by accident.
const event = z.strictObject({
  title: text,
  start_date: date,
  end_date: optional(date),
  time: optional(text),
  location: optional(text),
  summary: optional(text),
  rsvp: webUrl,
  featured: z.boolean().default(false),
  flyer: optional(imageId),
}).refine((value) => !value.end_date || value.end_date >= value.start_date, {
  path: ["end_date"],
  error: "end_date is before start_date",
});

const challenge = z.strictObject({
  title: text,
  prompt: text,
  status: optional(z.literal("completed", "Only \"completed\" is allowed. Use dates for current challenges")),
  start_date: optional(date),
  end_date: optional(date),
  when: optional(text),
  length: optional(text),
  order: z.number().int().default(0),
  link: optional(webUrl),
  playlist: optional(webUrl),
}).refine((value) => value.status === "completed" || (value.start_date && value.end_date), {
  error: "Add start_date and end_date, or status: completed",
}).refine((value) => !value.start_date || !value.end_date || value.end_date >= value.start_date, {
  path: ["end_date"],
  error: "end_date is before start_date",
});

const exampleChallenge = z.strictObject({
  id: slug,
  title: text,
  prompt: text,
  start_date: date,
  end_date: date,
}).refine((value) => value.end_date >= value.start_date, { path: ["end_date"], error: "end_date is before start_date" });

const photo = z.strictObject({ id: slug, alt: text, caption: text });

const imageSizes = z.record(z.union([imageId, z.string().regex(/^map\/preview-(wide|tall)$/)]), z.object({
  width: z.number(),
  height: z.number(),
  widths: z.array(z.number()).min(1),
}));

const links = z.strictObject({
  join_form: webUrl,
  discord: webUrl,
  meetup: webUrl,
  youtube: webUrl,
  linktree: webUrl,
  musicportland: webUrl,
  map_page: webUrl,
  map_suggest: webUrl,
});

const mapCategories = z.array(z.strictObject({ id: slug, name: text }));

/** Who a detail came from. "pmp" is our own knowledge; see docs/map.md. */
const source = z.enum(["pmp", "openstreetmap", "us-census", "google-my-maps"]);
const mapLocations = z.strictObject({
  type: z.literal("FeatureCollection"),
  features: z.array(z.strictObject({
    type: z.literal("Feature"),
    id: slug,
    geometry: z.strictObject({
      type: z.literal("Point"),
      // Catches the usual mistake of writing latitude first.
      coordinates: z.tuple([
        z.number().min(-125).max(-116, "Write longitude first, like [-122.65, 45.52]"),
        z.number().min(42).max(49.1),
      ]),
    }),
    properties: z.strictObject({
      name: text,
      categories: z.array(slug).min(1),
      address: optional(text),
      description: optional(text),
      website: optional(webUrl),
      approximate: optional(z.boolean()),
      sources: z.strictObject({ position: source, address: optional(source), website: optional(source) }),
      osm: optional(z.string().regex(/^(node|way|relation)\/\d+$/, "Write it like node/123")),
    }),
  })),
});

const navigation = z.array(z.strictObject({ title: text, url: z.string().regex(/^\/.*\/$/, "Start and end with /") }));

function check<T extends z.ZodType>(schema: T, value: unknown, file: string): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(`Problem in content/${file}:\n${z.prettifyError(result.error)}`);
  return result.data;
}

function parseYaml(source: string, file: string): unknown {
  try {
    return parse(source);
  } catch (error) {
    throw new Error(`Problem in content/${file}:\n${error instanceof Error ? error.message : error}`);
  }
}

async function readYaml<T extends z.ZodType>(schema: T, file: string) {
  return check(schema, parseYaml(await readFile(path.join(contentDir, file), "utf8"), file), file);
}

async function readFolder<T extends z.ZodType>(schema: T, folder: string) {
  const names = (await readdir(path.join(contentDir, folder))).filter((name) => name.endsWith(".md")).sort();
  return Promise.all(
    names.map(async (name) => {
      const file = `${folder}/${name}`;
      const source = await readFile(path.join(contentDir, file), "utf8");
      const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(source);
      if (!match) throw new Error(`Problem in content/${file}:\nStart the file with details between two --- lines`);
      return {
        slug: check(slug, name.slice(0, -3), file),
        bodyHtml: await marked.parse(match[2] ?? ""),
        fields: check(schema, parseYaml(match[1] ?? "", file), file),
      };
    }),
  );
}

export const readEvents = () => readFolder(event, "events");
export const readChallenges = () => readFolder(challenge, "challenges");
export const readExampleChallenges = () => readYaml(z.array(exampleChallenge), "example-challenges.yml");
export const readMapCategories = () => readYaml(mapCategories, "map/categories.yml");
// JSON is valid YAML, so the same reader and error messages work.
export const readMapLocations = () => readYaml(mapLocations, "map/locations.geojson");
export const readPhotos = () => readYaml(z.array(photo), "photos.yml");
export const readImageSizes = () => readYaml(imageSizes, "image-sizes.json");
export const readLinks = () => readYaml(links, "links.yml");
export const readNavigation = () => readYaml(navigation, "navigation.yml");
