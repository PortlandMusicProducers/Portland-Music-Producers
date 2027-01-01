// The shapes the site works with, wherever the data comes from.

/** A calendar date such as "2027-01-20". */
export type DateString = string;

/** An image made by `npm run import-image` or `npm run export-map-preview`, available at several widths. */
export type ImageAsset = { id: string; width: number; height: number; widths: number[] };

/** Pictures of the music map for the homepage: one for wide screens and one for phones. */
export type MapPreviewImages = { wide: ImageAsset; tall: ImageAsset };

export type CommunityEvent = {
  slug: string;
  title: string;
  startDate: DateString;
  endDate: DateString;
  time?: string;
  location?: string;
  summary?: string;
  rsvp: string;
  featured: boolean;
  flyer?: ImageAsset;
};
export type EventDetail = CommunityEvent & { bodyHtml: string };

/**
 * Challenges either have dates, or are marked completed because they ran before we kept
 * dates here. Ideas that haven't been announced don't belong in this repository at all.
 */
export type Challenge = {
  slug: string;
  title: string;
  prompt: string;
  order: number;
  completed: boolean;
  startDate?: DateString;
  endDate?: DateString;
  /** Loose timing for older challenges, such as "August 2024". */
  when?: string;
  length?: string;
};
export type ChallengeDetail = Challenge & { bodyHtml: string; link?: string; playlist?: string };

/** A challenge with dates, as shown in the year's challenge calendar. */
export type CalendarChallenge = {
  slug: string;
  title: string;
  prompt: string;
  startDate: DateString;
  endDate: DateString;
  /** Made up to fill out the prototype. Never scheduled, and has no page of its own. */
  example: boolean;
};

export type Photo = { id: string; alt: string; caption: string; image: ImageAsset };

export type SiteLinks = {
  joinForm: string;
  discord: string;
  meetup: string;
  youtube: string;
  linktree: string;
  /** Our partner, credited in the footer. */
  musicportland: string;
  mapPage: string;
  mapSuggest: string;
};

export type MapCategory = { id: string; name: string };
export type MapLocation = {
  id: string;
  name: string;
  /** Category ids. The first is the main one. */
  categories: string[];
  /** Longitude, then latitude. */
  position: [number, number];
  address?: string;
  description?: string;
  website?: string;
  /** True when only the street or neighborhood is known. */
  approximate?: boolean;
};
export type NavigationItem = { title: string; url: string };
