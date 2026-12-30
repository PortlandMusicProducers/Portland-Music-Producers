// Reads and validates the files in content/. Only index.server.ts should import this.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
import { parse } from "yaml";
import { z } from "zod";

const contentDir = path.resolve("content");

// Blank YAML values arrive as null; treat them as missing.
const optional = <T extends z.ZodType>(schema: T) => schema.nullish().transform((value) => value ?? undefined);
const list = <T extends z.ZodType>(schema: T) => z.array(schema).nullish().transform((value) => value ?? []);

const text = z.string().min(1);
const date = z.iso.date("Write dates like 2027-01-20");
const webUrl = z.url({ protocol: /^https?$/, error: "Use a full web address starting with https://" });
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase words and hyphens");
const placeholder = z.boolean().default(false);

const scheduled = z
  .object({
    title: text,
    start_date: date,
    end_date: optional(date),
    time: optional(text),
    location: optional(text),
    summary: optional(text),
    link: optional(webUrl),
    playlist: optional(webUrl),
    placeholder,
  })
  .refine((entry) => !entry.end_date || entry.end_date >= entry.start_date, {
    path: ["end_date"],
    error: "end_date is before start_date",
  });

const artist = z.object({
  title: text,
  genres: list(text),
  skills: list(text),
  collaboration: list(text),
  links: list(z.object({ label: text, url: webUrl })),
  placeholder,
});

const track = z.object({
  id: slug,
  title: text,
  artists: z.array(slug).min(1),
  genres: list(text),
  year: optional(z.number().int()),
  url: optional(webUrl),
  challenge: optional(slug),
  placeholder,
});

const photo = z.object({
  image: optional(text),
  alt: text,
  caption: optional(text),
  credit: optional(text),
  event: optional(slug),
  placeholder,
});

const links = z.object({
  discord: optional(webUrl),
  newsletter: optional(webUrl),
  map_embed: optional(webUrl),
  typeform_id: optional(text),
});

const navigation = z.array(z.object({ title: text, url: z.string().regex(/^\/.*\/$/, "Start and end with /") }));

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

export const readEvents = () => readFolder(scheduled, "events");
export const readChallenges = () => readFolder(scheduled, "challenges");
export const readArtists = () => readFolder(artist, "artists");
export const readTracks = () => readYaml(z.array(track), "tracks.yml");
export const readPhotos = () => readYaml(z.array(photo), "photos.yml");
export const readLinks = () => readYaml(links, "links.yml");
export const readNavigation = () => readYaml(navigation, "navigation.yml");
