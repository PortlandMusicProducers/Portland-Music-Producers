// The only place pages get data from. Everything is async and returns the types in
// app/domain, so the files behind it can be replaced by Supabase without changing pages.
import { byStartDate } from "../domain/schedule";
import type {
  Artist, ArtistDetail, ChallengeDetail, EventDetail, NavigationItem, Photo, Ref, ScheduledEntry, SiteLinks, Track,
} from "../domain/types";
import * as files from "./files.server";

type ScheduledFile = Awaited<ReturnType<typeof files.readEvents>>[number];
type ArtistFile = Awaited<ReturnType<typeof files.readArtists>>[number];

function toEntry(kind: ScheduledEntry["kind"], { slug, fields }: ScheduledFile): ScheduledEntry {
  return {
    kind,
    slug,
    title: fields.title,
    startDate: fields.start_date,
    endDate: fields.end_date ?? fields.start_date,
    time: fields.time,
    location: fields.location,
    summary: fields.summary,
    placeholder: fields.placeholder,
  };
}

function toArtist({ slug, fields }: ArtistFile): Artist {
  const { title, genres, skills, collaboration, placeholder } = fields;
  return { slug, title, genres, skills, collaboration, placeholder };
}

function findRef(items: { slug: string; fields: { title: string } }[], slug: string, usedIn: string): Ref {
  const item = items.find((candidate) => candidate.slug === slug);
  if (!item) throw new Error(`Problem in content/${usedIn}:\nNothing is named "${slug}"`);
  return { slug, title: item.fields.title };
}

export async function getEvents(): Promise<ScheduledEntry[]> {
  return (await files.readEvents()).map((file) => toEntry("event", file)).sort(byStartDate);
}

export async function getEvent(slug: string): Promise<EventDetail | undefined> {
  const file = (await files.readEvents()).find((event) => event.slug === slug);
  return file && { ...toEntry("event", file), bodyHtml: file.bodyHtml, link: file.fields.link };
}

export async function getChallenges(): Promise<ScheduledEntry[]> {
  return (await files.readChallenges()).map((file) => toEntry("challenge", file)).sort(byStartDate);
}

export async function getChallenge(slug: string): Promise<ChallengeDetail | undefined> {
  const file = (await files.readChallenges()).find((challenge) => challenge.slug === slug);
  return (
    file && {
      ...toEntry("challenge", file),
      bodyHtml: file.bodyHtml,
      link: file.fields.link,
      playlist: file.fields.playlist,
    }
  );
}

export async function getArtists(): Promise<Artist[]> {
  return (await files.readArtists()).map(toArtist).sort((a, b) => a.title.localeCompare(b.title));
}

export async function getArtist(slug: string): Promise<ArtistDetail | undefined> {
  const file = (await files.readArtists()).find((artist) => artist.slug === slug);
  return file && { ...toArtist(file), bodyHtml: file.bodyHtml, links: file.fields.links };
}

export async function getTracks(filter: { artist?: string; challenge?: string } = {}): Promise<Track[]> {
  const [tracks, artists, challenges] = await Promise.all([
    files.readTracks(), files.readArtists(), files.readChallenges(),
  ]);
  return tracks
    .map((track) => ({
      ...track,
      artists: track.artists.map((slug) => findRef(artists, slug, "tracks.yml")),
      challenge: track.challenge ? findRef(challenges, track.challenge, "tracks.yml") : undefined,
    }))
    .filter((track) => !filter.artist || track.artists.some((artist) => artist.slug === filter.artist))
    .filter((track) => !filter.challenge || track.challenge?.slug === filter.challenge);
}

export async function getPhotos(): Promise<Photo[]> {
  const [photos, events] = await Promise.all([files.readPhotos(), files.readEvents()]);
  return photos.map((photo) => ({
    ...photo,
    event: photo.event ? findRef(events, photo.event, "photos.yml") : undefined,
  }));
}

export async function getLinks(): Promise<SiteLinks> {
  const links = await files.readLinks();
  return {
    discord: links.discord,
    newsletter: links.newsletter,
    mapEmbed: links.map_embed,
    typeformId: links.typeform_id,
  };
}

export async function getNavigation(): Promise<NavigationItem[]> {
  return files.readNavigation();
}
