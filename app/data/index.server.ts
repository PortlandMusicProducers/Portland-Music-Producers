// The only place pages get data from. Everything is async and returns the types in
// app/domain, so the files behind it can be replaced by Supabase without changing pages.
import { byName } from "../domain/locations";
import { byNewestChallenge } from "../domain/schedule";
import type {
  CalendarChallenge, Challenge, ChallengeDetail, CommunityEvent, EventDetail, ImageAsset, MapCategory, MapLocation, MapPreviewImages,
  NavigationItem, Photo, SiteLinks,
} from "../domain/types";
import * as files from "./files.server";

type EventFile = Awaited<ReturnType<typeof files.readEvents>>[number];
type ChallengeFile = Awaited<ReturnType<typeof files.readChallenges>>[number];
type ImageSizes = Awaited<ReturnType<typeof files.readImageSizes>>;

function findImage(sizes: ImageSizes, id: string, usedIn: string): ImageAsset {
  const size = sizes[id];
  if (!size) throw new Error(`Problem in content/${usedIn}:\nNo image named "${id}". Add it with npm run import-image`);
  return { id, ...size };
}

function toEvent({ slug, fields }: EventFile, sizes: ImageSizes): CommunityEvent {
  return {
    slug,
    title: fields.title,
    startDate: fields.start_date,
    endDate: fields.end_date ?? fields.start_date,
    time: fields.time,
    location: fields.location,
    summary: fields.summary,
    rsvp: fields.rsvp,
    featured: fields.featured,
    flyer: fields.flyer ? findImage(sizes, fields.flyer, `events/${slug}.md`) : undefined,
  };
}

function toChallenge({ slug, fields }: ChallengeFile): Challenge {
  return {
    slug,
    title: fields.title,
    prompt: fields.prompt,
    order: fields.order,
    completed: fields.status === "completed",
    startDate: fields.start_date,
    endDate: fields.end_date,
    when: fields.when,
    length: fields.length,
  };
}

export async function getEvents(): Promise<CommunityEvent[]> {
  const [events, sizes] = await Promise.all([files.readEvents(), files.readImageSizes()]);
  return events.map((file) => toEvent(file, sizes)).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export async function getEvent(slug: string): Promise<EventDetail | undefined> {
  const [events, sizes] = await Promise.all([files.readEvents(), files.readImageSizes()]);
  const file = events.find((event) => event.slug === slug);
  return file && { ...toEvent(file, sizes), bodyHtml: file.bodyHtml };
}

export async function getChallenges(): Promise<Challenge[]> {
  return (await files.readChallenges()).map(toChallenge).sort(byNewestChallenge);
}

export async function getChallenge(slug: string): Promise<ChallengeDetail | undefined> {
  const file = (await files.readChallenges()).find((challenge) => challenge.slug === slug);
  return (
    file && { ...toChallenge(file), bodyHtml: file.bodyHtml, link: file.fields.link, playlist: file.fields.playlist }
  );
}

/** Every challenge that touches the year, real or example, in date order. */
export async function getChallengeCalendar(year: number): Promise<CalendarChallenge[]> {
  const [challenges, examples] = await Promise.all([getChallenges(), files.readExampleChallenges()]);
  const real = challenges.flatMap(({ slug, title, prompt, startDate, endDate }) =>
    startDate && endDate ? [{ slug, title, prompt, startDate, endDate, example: false }] : [],
  );
  const madeUp = examples.map(({ id, title, prompt, start_date, end_date }) =>
    ({ slug: `example-${id}`, title, prompt, startDate: start_date, endDate: end_date, example: true }),
  );
  return [...real, ...madeUp]
    .filter(({ startDate, endDate }) => startDate <= `${year}-12-31` && endDate >= `${year}-01-01`)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.slug.localeCompare(b.slug));
}

export async function getPhotos(): Promise<Photo[]> {
  const [photos, sizes] = await Promise.all([files.readPhotos(), files.readImageSizes()]);
  return photos.map((photo) => ({ ...photo, image: findImage(sizes, `photos/${photo.id}`, "photos.yml") }));
}

/** Pictures of the music map, made by `npm run export-map-preview`. */
export async function getMapPreview(): Promise<MapPreviewImages> {
  const sizes = await files.readImageSizes();
  const picture = (id: string): ImageAsset => {
    const size = sizes[id];
    if (!size) throw new Error(`No picture named "${id}". Make it with npm run export-map-preview`);
    return { id, ...size };
  };
  return { wide: picture("map/preview-wide"), tall: picture("map/preview-tall") };
}

/** Everything on the music map. Where each detail came from stays in the file, since visitors don't need it. */
export async function getMusicMap(): Promise<{ categories: MapCategory[]; locations: MapLocation[] }> {
  const [categories, { features }] = await Promise.all([files.readMapCategories(), files.readMapLocations()]);
  const known = new Set(categories.map(({ id }) => id));
  const ids = new Set<string>();
  const locations = features.map(({ id, geometry, properties }) => {
    const problem = (message: string) => new Error(`Problem in content/map/locations.geojson:\n${id}: ${message}`);
    if (ids.has(id)) throw problem("this id is used twice");
    ids.add(id);
    const unknown = properties.categories.find((category) => !known.has(category));
    if (unknown) throw problem(`no category "${unknown}" in categories.yml`);
    const { name, categories, address, description, website, approximate } = properties;
    return { id, name, categories, position: geometry.coordinates, address, description, website, approximate };
  });
  return { categories, locations: locations.sort(byName) };
}

export async function getLinks(): Promise<SiteLinks> {
  const links = await files.readLinks();
  return {
    joinForm: links.join_form,
    discord: links.discord,
    meetup: links.meetup,
    youtube: links.youtube,
    linktree: links.linktree,
    musicportland: links.musicportland,
    mapPage: links.map_page,
    mapSuggest: links.map_suggest,
  };
}

export async function getNavigation(): Promise<NavigationItem[]> {
  return files.readNavigation();
}
