import { isAppearance, type Appearance } from "../platformer/appearance";
import { knockLines, tries, type Try } from "../platformer/lockedDoor";
import { cleanName } from "../visitors/identity";

/**
 * What visitors tell one another. Kept small, and checked on arrival: the channel is public, so
 * anything received may be malformed or sent by anyone.
 */

/** Who someone is, shared once when they arrive and again when it changes. */
export type VisitorInfo = { id: string; name: string; look: Appearance };

export const moods = ["awake", "dancing", "resting", "sleeping"] as const;
export const rests = ["sit", "lean", "dangle", "lie"] as const;
export type SharedMood = (typeof moods)[number];
export type SharedRest = (typeof rests)[number];

/**
 * Where a character is and what it is doing. Positions are relative to the layout, not the screen:
 * `k` names an element on the page by its place in the document, which is the same for every
 * visitor, and `u`, `v` place the feet within that element's box (0 to 1, beyond it when in the
 * air). `pu`, `pv` give the same point as a fraction of the whole page, for when the element is
 * hidden at some screen size. Speeds are in character heights per second, so they suit any size.
 */
export type SharedState = {
  k: string;
  u: number;
  v: number;
  pu: number;
  pv: number;
  vx: number;
  vy: number;
  /** Facing: 1 right, -1 left. */
  f: 1 | -1;
  /** On the ground. */
  g: boolean;
  mood: SharedMood;
  rest: SharedRest | null;
  /** Playing (steering their character) rather than browsing. */
  play: boolean;
  /** Counts waves, so each one is seen once. */
  wave: number;
  /** Counts arrivals: each time the character drops into view somewhere new. */
  arrive: number;
  /** Counts tries at a locked door, so each one is seen once. */
  knock: number;
  /** How the last try went at the door, or null when said from elsewhere (a click on the door). */
  how: Try | null;
  /** What was said on the last try: a line's place in `knocks.ts`, never free text. -1 for nothing. */
  line: number;
  /** How fed up with the door it looks, 0 to 1. */
  fret: number;
};

const finite = (value: unknown, low: number, high: number): number | null =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : null;

/** The visitor info in a presence entry, or null if it isn't valid. */
export function readInfo(value: unknown): VisitorInfo | null {
  const raw = (value ?? {}) as Record<string, unknown>;
  const name = cleanName(raw.name);
  if (typeof raw.id !== "string" || !/^[\w:-]{8,80}$/.test(raw.id) || !name || !isAppearance(raw.look)) return null;
  return { id: raw.id, name, look: raw.look };
}

/** A state message, or null if it isn't valid. Numbers are clamped to sensible ranges. */
export function readState(value: unknown): SharedState | null {
  const raw = (value ?? {}) as Record<string, unknown>;
  const k = typeof raw.k === "string" && raw.k.length <= 96 && /^[\d.]*$/.test(raw.k) ? raw.k : null;
  const u = finite(raw.u, -4, 5);
  const v = finite(raw.v, -200, 200);
  const pu = finite(raw.pu, -1, 2);
  const pv = finite(raw.pv, -1, 2);
  const vx = finite(raw.vx, -60, 60);
  const vy = finite(raw.vy, -60, 60);
  const wave = finite(raw.wave, 0, 1e6);
  const arrive = finite(raw.arrive, 0, 1e6);
  const knock = finite(raw.knock, 0, 1e6) ?? 0;
  const fret = finite(raw.fret, 0, 1) ?? 0;
  const how = tries.includes(raw.how as Try) ? (raw.how as Try) : null;
  const line = Number.isInteger(raw.line) && (raw.line as number) >= 0 && (raw.line as number) < knockLines.length ? (raw.line as number) : -1;
  if (k === null || u === null || v === null || pu === null || pv === null || vx === null || vy === null || wave === null || arrive === null) return null;
  const mood = moods.includes(raw.mood as SharedMood) ? (raw.mood as SharedMood) : "awake";
  const rest = rests.includes(raw.rest as SharedRest) ? (raw.rest as SharedRest) : null;
  return { k, u, v, pu, pv, vx, vy, f: raw.f === -1 ? -1 : 1, g: raw.g === true, mood, rest, play: raw.play === true, wave, arrive, knock, how, line, fret };
}

/** Rounds a state for sending, so tiny wobbles don't count as changes and messages stay short. */
export function roundState(state: SharedState): SharedState {
  const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
  return { ...state, u: round(state.u, 4), v: round(state.v, 3), pu: round(state.pu, 5), pv: round(state.pv, 5), vx: round(state.vx, 1), vy: round(state.vy, 1), fret: round(state.fret, 2) };
}

/** Whether two states would look the same to someone watching. */
export function sameState(a: SharedState | null, b: SharedState): boolean {
  if (!a) return false;
  return (Object.keys(b) as (keyof SharedState)[]).every((key) => a[key] === b[key]);
}

/**
 * Lets through at most `rate` messages a second per sender, with bursts up to `burst`. Anyone
 * sending more has the extra dropped.
 */
export class RateLimit {
  private buckets = new Map<string, { tokens: number; at: number }>();
  constructor(
    private rate: number,
    private burst: number,
  ) {}

  allow(sender: string, now: number): boolean {
    const bucket = this.buckets.get(sender) ?? { tokens: this.burst, at: now };
    bucket.tokens = Math.min(this.burst, bucket.tokens + ((now - bucket.at) / 1000) * this.rate);
    bucket.at = now;
    this.buckets.set(sender, bucket);
    if (bucket.tokens < 1) return false;
    bucket.tokens -= 1;
    return true;
  }

  forget(sender: string) {
    this.buckets.delete(sender);
  }
}
