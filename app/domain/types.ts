// The shapes the site works with, wherever the data comes from.

/** A calendar date such as "2027-01-20". */
export type DateString = string;

export type Ref = { slug: string; title: string };

export type ScheduledEntry = Ref & {
  kind: "event" | "challenge";
  startDate: DateString;
  endDate: DateString;
  time?: string;
  location?: string;
  summary?: string;
  placeholder: boolean;
};

export type EventDetail = ScheduledEntry & { bodyHtml: string; link?: string };
export type ChallengeDetail = EventDetail & { playlist?: string };

export type Artist = Ref & {
  genres: string[];
  skills: string[];
  collaboration: string[];
  placeholder: boolean;
};

export type ArtistDetail = Artist & {
  bodyHtml: string;
  links: { label: string; url: string }[];
};

export type Track = {
  id: string;
  title: string;
  artists: Ref[];
  genres: string[];
  year?: number;
  url?: string;
  challenge?: Ref;
  placeholder: boolean;
};

export type Photo = {
  image?: string;
  alt: string;
  caption?: string;
  credit?: string;
  event?: Ref;
  placeholder: boolean;
};

export type SiteLinks = { discord?: string; newsletter?: string; mapEmbed?: string; typeformId?: string };
export type NavigationItem = { title: string; url: string };
