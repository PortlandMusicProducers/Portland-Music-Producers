import type { SharedState, VisitorInfo } from "../multiplayer/protocol";
import type { Anchors } from "./anchors";
import type { Colors } from "./appearance";
import { Character, tryLength } from "./character";
import { knockLines, readingTime, type Try } from "./lockedDoor";
import { Speech } from "./speech";
import { skyTop } from "./sky";
import type { Body, Events, Tuning } from "./physics";
import { topAt, type Surface } from "./terrain";

/** Remote characters are shown this far behind real time, so there are two updates to move smoothly between. */
const delay = 120;
/** How long to keep going on the last speed heard when an update is late. */
const coast = 250;
/** More than this many character heights at once is a jump to somewhere new, not movement. */
const leap = 4;
/** Most other visitors shown at once. */
const most = 40;

type Snapshot = { at: number; x: number; y: number; el: Element | null; state: SharedState; fired: boolean };

type Remote = {
  info: VisitorInfo;
  character: Character;
  tag: HTMLElement;
  beacon: HTMLElement;
  speech: Speech;
  body: Body;
  snapshots: Snapshot[];
  last: SharedState | null;
  /** The last state acted out. */
  acted: SharedState | null;
  shown: boolean;
};

/**
 * Other visitors' characters on this page. Each is drawn by the same Character as the visitor's
 * own, moved smoothly between the updates they send, and placed by layout-relative positions, so it
 * stands on the same things on every screen. Someone off screen gets a small marker at the edge
 * pointing to where they are.
 */
export class Remotes {
  private remotes = new Map<string, Remote>();
  private beacons = document.createElement("div");

  constructor(
    private layer: HTMLElement,
    private anchors: Anchors,
    private colorsOf: (info: VisitorInfo) => Colors,
    private calm: boolean,
    /** Someone tried a door where they stand, so it can rattle here too. */
    private onTry: (x: number, y: number, kind: Try) => void = () => {},
  ) {
    this.beacons.className = "platformer-beacons";
    this.beacons.setAttribute("aria-hidden", "true");
    document.body.append(this.beacons);
  }

  get count() {
    return this.remotes.size;
  }

  join(key: string, info: VisitorInfo, t: Tuning) {
    const known = this.remotes.get(key);
    if (known) {
      // A new name or look.
      known.info = info;
      known.tag.textContent = info.name;
      known.beacon.dataset.name = info.name;
      const character = new Character(this.colorsOf(info), this.calm);
      character.resize(t.height);
      known.character.element.replaceWith(character.element);
      known.character = character;
      return;
    }
    if (this.remotes.size >= most) return;
    const character = new Character(this.colorsOf(info), this.calm);
    character.resize(t.height);
    character.presence = 0;
    character.element.hidden = true;
    const tag = document.createElement("span");
    tag.className = "platformer-tag";
    tag.textContent = info.name;
    tag.hidden = true;
    const beacon = document.createElement("span");
    beacon.className = "platformer-beacon";
    beacon.dataset.name = info.name;
    beacon.hidden = true;
    const speech = new Speech();
    this.layer.append(character.element, tag, speech.element);
    this.beacons.append(beacon);
    const body: Body = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, ground: null, coyote: 0, buffer: 0, jumps: 0, dropFrom: null };
    this.remotes.set(key, { info, character, tag, beacon, speech, body, snapshots: [], last: null, acted: null, shown: false });
  }

  leave(key: string) {
    const remote = this.remotes.get(key);
    if (!remote) return;
    remote.character.element.remove();
    remote.tag.remove();
    remote.speech.element.remove();
    remote.beacon.remove();
    this.remotes.delete(key);
  }

  state(key: string, state: SharedState, t: Tuning) {
    const remote = this.remotes.get(key);
    if (!remote) return;
    const now = performance.now();
    const { x, y, el } = this.anchors.fromShared(state);
    const previous = remote.snapshots.at(-1);
    const moved = previous ? Math.hypot(x - previous.x, y - previous.y) / t.height : Infinity;
    if (!remote.last || state.arrive !== remote.last.arrive || moved > leap) {
      // Somewhere new: appear there, rather than sliding across the page.
      remote.snapshots = [];
      remote.character.presence = 0;
      Object.assign(remote.body, { x, y });
    }
    remote.snapshots.push({ at: now, x, y, el, state, fired: false });
    if (remote.snapshots.length > 20) remote.snapshots.shift();
    remote.last = state;
  }

  /** Works out positions again after the page's layout changes. */
  relayout(t: Tuning) {
    for (const remote of this.remotes.values()) {
      remote.character.resize(t.height);
      for (const snapshot of remote.snapshots) Object.assign(snapshot, this.anchors.fromShared(snapshot.state));
    }
  }

  frame(dt: number, t: Tuning, surfaces: Surface[]) {
    const now = performance.now();
    const playback = now - delay;
    const top = skyTop();
    const bottom = scrollY + innerHeight;
    const width = document.documentElement.clientWidth;
    for (const remote of this.remotes.values()) {
      const { body, character, snapshots } = remote;
      if (snapshots.length === 0) continue;

      // What happened up to now, in order: jumps, landings, waves, moods.
      for (const snapshot of snapshots) {
        if (snapshot.fired || snapshot.at > playback) continue;
        snapshot.fired = true;
        this.happen(remote, snapshot, t);
      }
      while (snapshots.length > 2 && snapshots[1]!.at <= playback) snapshots.shift();

      // Where it is now: between the two updates either side, or carrying on from the last.
      const [a, b] = snapshots;
      let x: number, y: number;
      if (b && playback >= a!.at) {
        const f = Math.min(1, (playback - a!.at) / Math.max(1, b.at - a!.at));
        x = a!.x + (b.x - a!.x) * f;
        y = a!.y + (b.y - a!.y) * f;
      } else {
        const last = snapshots.at(-1)!;
        const ahead = Math.min(coast, Math.max(0, playback - last.at)) / 1000;
        const moving = last.state.g ? 0 : 1;
        x = last.x + last.state.vx * t.height * ahead;
        y = last.y + last.state.vy * t.height * ahead * moving;
      }
      const latest = snapshots.at(-1)!.state;
      // On the ground, it stands on whatever is there on this screen.
      if (latest.g) y = nearestTop(surfaces, x, y, t.height * 0.6) ?? y;
      body.x = x;
      body.y = y;
      body.vx = latest.vx * t.height;
      body.vy = latest.vy * t.height;
      body.facing = latest.f;
      character.fret = latest.fret;
      body.ground = latest.g ? (surfaces[0] ?? null) : null;

      const target = 1;
      character.presence += Math.sign(target - character.presence) * Math.min(Math.abs(target - character.presence), dt * 4);

      const visible = y > top - t.height * 0.2 && y - t.height < bottom + t.height * 0.2;
      if (visible) {
        character.update(body, t, dt, latest.play && Math.abs(latest.vx) > 0.05);
        character.draw(body, t);
        character.place(x, y);
        const [hx, hy] = character.head(body.facing);
        remote.tag.style.transform = `translate(${x + hx * 0.3}px, ${y + hy - t.height * 0.08}px)`;
        remote.tag.classList.toggle("is-browsing", !latest.play);
        remote.tag.style.opacity = String(character.presence);
      }
      remote.speech.frame(dt, x, y + character.head(body.facing)[1] - t.height * 0.08, visible);
      if (visible !== remote.shown) {
        character.element.hidden = !visible;
        remote.tag.hidden = !visible;
        remote.shown = visible;
      }

      // Off screen: a marker at the top or bottom edge, below or above where they are.
      const above = y < top + t.height * 0.3;
      const below = y - t.height * 0.7 > bottom;
      remote.beacon.hidden = !(above || below);
      if (above || below) {
        remote.beacon.dataset.side = above ? "top" : "bottom";
        remote.beacon.style.left = `${Math.min(Math.max(x - scrollX, 56), width - 56)}px`;
        remote.beacon.classList.toggle("is-browsing", !latest.play);
      }
    }
  }

  private happen(remote: Remote, snapshot: Snapshot, t: Tuning) {
    const { state } = snapshot;
    const before = remote.acted;
    remote.acted = state;
    const events: Events = {};
    if (before?.g && !state.g && state.vy < -1) events.jumped = true;
    if (before && !before.g && state.g) events.landed = Math.max(400, Math.abs(before.vy) * t.height);
    remote.character.react(events);
    if (before && state.wave !== before.wave) remote.character.greet();
    if (before && state.knock !== before.knock && state.line >= 0) {
      // At the door: the same try, then the same line once it's done. From elsewhere: just the line.
      const text = knockLines[state.line]!;
      if (state.how) {
        remote.character.attempt(state.how);
        this.onTry(snapshot.x, snapshot.y, state.how);
      }
      // Sung lines are danced to: that comes with their mood.
      remote.speech.say(text, readingTime(text), state.how ? tryLength : 0);
    }
    remote.character.follow(state.mood, state.rest, state.f);
  }

  destroy() {
    for (const key of [...this.remotes.keys()]) this.leave(key);
    this.beacons.remove();
  }
}

/** The top edge nearest to y at x, within range above or below, if there is one. */
function nearestTop(surfaces: Surface[], x: number, y: number, range: number): number | null {
  let best: number | null = null;
  for (const surface of surfaces) {
    if (x < surface.left + surface.dx || x > surface.right + surface.dx || y + range < surface.top + surface.dy || y - range > surface.bottom + surface.dy) continue;
    const top = topAt(surface, x);
    if (Math.abs(top - y) <= range && (best === null || Math.abs(top - y) < Math.abs(best - y))) best = top;
  }
  return best;
}
