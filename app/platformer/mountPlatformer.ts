import type { VisitorInfo } from "../multiplayer/protocol";
import type { JoinRoom, Room } from "../multiplayer/room";
import { loadIdentity, saveIdentity, type Identity } from "../visitors/identity";
import { Anchors } from "./anchors";
import { colorsFor, type Appearance } from "./appearance";
import { Character, tryLength } from "./character";
import { isSung, LockedDoor, readingTime, tries, type Try } from "./lockedDoor";
import { measureWorld, type Portal } from "./measure";
import { noInput, spawnBody, step, tuning, type Body, type Events, type Input, type Tuning } from "./physics";
import { findRest } from "./rest";
import { Remotes } from "./remotes";
import { skyTop } from "./sky";
import { Speech } from "./speech";
import { findSpawn } from "./spawn";
import { highest, topAt, type Surface } from "./terrain";
import type { WorldSpec } from "./types";
import { askName } from "./welcome";
import "./platformer.css";

const tick = 1 / 120;
type Hold = "left" | "right" | "down" | "jumpHeld" | "up";
const keys: Record<string, Hold> = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowUp: "up", KeyW: "up",
  Space: "jumpHeld",
  ArrowDown: "down", KeyS: "down",
};
/**
 * Keys that wake the character. Until one of them is pressed, Space and the up and down
 * arrows keep scrolling the page, so visitors who never play lose nothing.
 */
const waking = new Set(["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "KeyW", "KeyS"]);
/** Where keys belong to the page: typing, choosing, and widgets that use the arrow keys. */
const busy =
  "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role=slider], [role=spinbutton], [role=listbox], [role=combobox], [role=menu], [role=menubar], [role=radiogroup], [role=tablist], [role=grid], [role=tree], dialog[open]";
/** Things Space and Enter press. */
const pressable = "a[href], button, summary, label, [role=button], [role=link], [role=checkbox], [role=switch], [tabindex]:not([tabindex='-1'])";
/** Landing on an instrument again within this long doesn't play it again. */
const pressDebounce = 250;

export type Options = {
  /** Who the visitor is. Defaults to the one remembered on this device. */
  identity?: Identity;
  /** A shared space to show other visitors in. Without one, each visitor sees only their own character. */
  joinRoom?: JoinRoom;
};

/**
 * Puts a visitor's character on the page, once they have introduced themselves with a name tag
 * (asked for on their first visit, then remembered). Returns a function that removes it again.
 */
export function mountPlatformer(world: WorldSpec, options: Options = {}): () => void {
  const identity = options.identity ?? loadIdentity();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const colors = colorReader();
  let closed = false;
  let stop: (() => void) | undefined;
  const asking = new AbortController();
  if (identity.name) stop = enter(world, identity, colors, calm, options.joinRoom);
  else {
    saveIdentity(identity);
    void askName({ colors: colorsFor(identity.appearance, colors), calm, signal: asking.signal }).then((name) => {
      if (closed || !name) return;
      identity.name = name;
      saveIdentity(identity);
      stop = enter(world, identity, colors, calm, options.joinRoom);
    });
  }
  return () => {
    closed = true;
    asking.abort();
    stop?.();
  };
}

/** Reads palette colors from the page's CSS, so characters always match the site. */
function colorReader() {
  const palette = getComputedStyle(document.documentElement);
  const fallbacks: Record<string, string> = { ink: "#131211", paper: "#fdfaf3" };
  return (name: string) => palette.getPropertyValue(`--${name}`).trim() || fallbacks[name] || "#f2452b";
}

/**
 * The character itself. It stands somewhere in view from the start, comes along when the visitor
 * scrolls, and is steered with the arrow keys or WASD. It never takes a click, never changes the
 * layout, and never scrolls the page except to keep up with a character the visitor is steering.
 * Other visitors in the same room appear alongside it.
 */
function enter(world: WorldSpec, identity: Identity, color: (name: string) => string, calm: boolean, joinRoom?: JoinRoom): () => void {
  const debug = new URLSearchParams(location.search).has("platforms");
  const colorsOf = (look: Appearance) => colorsFor(look, color);

  const layer = document.createElement("div");
  layer.className = "platformer";
  layer.setAttribute("aria-hidden", "true");
  const character = new Character(colorsOf(identity.appearance), calm);
  const hint = document.createElement("span");
  hint.className = "platformer-hint";
  hint.textContent = "↑";
  hint.hidden = true;
  // Their own name tag, above their character. Clicking it changes the name.
  const tag = document.createElement("button");
  tag.type = "button";
  tag.tabIndex = -1;
  tag.className = "platformer-tag is-self";
  tag.textContent = identity.name;
  tag.title = "Change your name";
  const speech = new Speech();
  layer.append(character.element, tag, speech.element, hint);
  document.body.append(layer);

  // On touch screens, tapping the character brings up buttons to steer it.
  const pad = document.createElement("div");
  pad.className = "platformer-pad";
  pad.hidden = true;
  pad.innerHTML = `
    <button type="button" data-hold="left" aria-label="Run left">◀</button>
    <button type="button" data-hold="right" aria-label="Run right">▶</button>
    <button type="button" data-hold="down" aria-label="Drop down">▼</button>
    <button type="button" data-hold="up" aria-label="Jump">▲</button>`;
  document.body.append(pad);

  let surfaces: Surface[] = [];
  let portals: Portal[] = [];
  let movers = new Map<Surface, { el: Element; left: number; top: number }>();
  let t: Tuning = tuning(1);
  let body: Body = spawnBody(0, 0);
  let spawned = false;
  /** Set once the visitor first moves the character. From then on it stays where they left it. */
  let awake = false;
  /** Set while the visitor steers a character in view; cleared when they scroll the page themselves. */
  let steering = false;
  let dirty = true;
  let frame = 0;
  let last = performance.now();
  let spare = 0;
  let ownScroll = scrollY;
  let settle = 0;
  let underfoot: Element | null = null;
  /** Trying a locked door: where to stand, and what to say once the try is done. */
  let entering: { portal: Portal; x: number; time: number; text: string } | null = null;
  /** This visitor's tries at the door, remembered for the session. */
  const door = new LockedDoor();
  /** Counted, and shared with how it went, so others see each try once. */
  let knocks = 0;
  let lastTry: { how: Try | null; line: number } = { how: null, line: -1 };
  const pressed = new WeakMap<HTMLElement, number>();
  const input: Input = { ...noInput };
  const held = { up: false };
  /** Counted, and shared, so others see each wave and each arrival once. */
  let waves = 0;
  let arrivals = 0;
  /** What the character last stood on, which its position is shared relative to. */
  let anchor: Element | null = null;
  let renaming = false;
  const leaving = new AbortController();

  // Everyone else
  const anchors = new Anchors();
  const remotes = new Remotes(layer, anchors, (info) => colorsOf(info.look), calm, (x, y, kind) => {
    const portal = portals.find((each) => x > each.left - t.halfWidth * 2 && x < each.right + t.halfWidth * 2 && Math.abs(y - each.bottom) < t.height * 0.5);
    if (portal) rattle(portal.el, kind);
  });
  const info = (): VisitorInfo => ({ id: identity.id, name: identity.name, look: identity.appearance });
  let room: Room | undefined;
  try {
    room = joinRoom?.(world.id, info(), {
      join: (key, who) => remotes.join(key, who, t),
      leave: (key) => remotes.leave(key),
      state: (key, state) => remotes.state(key, state, t),
    });
  } catch {
    // No multiplayer: everything else carries on.
  }

  const view = () => ({ left: scrollX, top: scrollY, width: document.documentElement.clientWidth, height: innerHeight });
  // The sky above the page counts as in view while the window is at the top, so a character that
  // jumps up out of the page stays drawn and steerable until it falls back.
  const inView = (whole: boolean) => {
    const top = skyTop();
    return whole ? body.y - t.height >= top && body.y <= scrollY + innerHeight : body.y > top && body.y - t.height < scrollY + innerHeight;
  };

  // Measuring

  function remeasure() {
    dirty = false;
    // Movement scales with the page; the character itself is sized a little differently, so it
    // stays readable on phones without crowding large screens.
    const width = document.documentElement.clientWidth;
    const scale = Math.min(Math.max(width / 1250, 0.75), 1.3);
    const size = Math.min(Math.max(width / 1440, 0.55), 1.15) * 1.9;
    t = tuning(scale, size);
    character.resize(t.height);

    // Remember where it stands, as a fraction of the thing it stands on, to keep it there.
    const ground = body.ground;
    const anchor = ground?.el ? { el: ground.el, line: ground.line, along: (body.x - ground.left - ground.dx) / Math.max(1, ground.right - ground.left) } : null;

    layer.style.height = "0";
    ({ surfaces, portals } = measureWorld(world, t.height));
    anchors.reset();
    remotes.relayout(t);
    layer.style.height = `${document.documentElement.scrollHeight}px`;
    movers = new Map();
    for (const surface of surfaces) {
      const el = surface.el?.closest("[data-behavior]");
      if (el) {
        const rect = el.getBoundingClientRect();
        movers.set(surface, { el, left: rect.left + scrollX, top: rect.top + scrollY });
      }
    }

    if (!spawned) {
      arrive(!calm);
      spawned = true;
    } else if (anchor) {
      const same = surfaces.find((surface) => surface.el === anchor.el && surface.line === anchor.line);
      const x = same && same.left + anchor.along * (same.right - same.left);
      const y = same && x !== undefined ? topAt(same, x) : NaN;
      if (same && x !== undefined && !Number.isNaN(y)) Object.assign(body, { x, y, ground: same });
      else reground();
    } else reground();
    if (!awake && !inView(true)) arrive(false);
    drawDebug();
  }

  /** Stands the character on whatever is now under its feet, quietly, without landing on it. */
  function reground() {
    const hit = highest(surfaces, [body.x], body.y - t.height * 0.5, body.y + t.height * 0.5);
    body.ground = hit?.surface ?? null;
    if (hit) body.y = hit.y;
  }

  /** Puts the character somewhere in view, dropping in from a little above unless motion is reduced. */
  function arrive(dropIn: boolean) {
    const spot = findSpawn(surfaces, view(), t);
    const facing = body.facing;
    if (spot) {
      body = spawnBody(spot.x, spot.y);
      body.ground = spot.surface;
    } else {
      // Nothing in view to stand on: fall in from the top and land wherever.
      body = spawnBody(scrollX + view().width * (0.3 + Math.random() * 0.4), scrollY + t.height * 1.2);
    }
    body.facing = spawned ? facing : Math.random() < 0.5 ? 1 : -1;
    character.wake();
    arrivals++;
    anchor = null;
    if (dropIn && spot) {
      body.y = Math.max(spot.y - Math.min(innerHeight * 0.25, 220 * (t.height / 48)), scrollY + t.height);
      body.ground = null;
      // Falls past anything on the way, like a drop, to land where it was meant to.
      body.dropFrom = spot.y - t.dropDepth;
    }
    setUnderfoot(null);
  }

  function followMovers() {
    for (const [surface, mover] of movers) {
      const rect = mover.el.getBoundingClientRect();
      const dx = rect.left + scrollX - mover.left;
      const dy = rect.top + scrollY - mover.top;
      surface.ddx = dx - surface.dx;
      surface.ddy = dy - surface.dy;
      surface.dx = dx;
      surface.dy = dy;
    }
    if (body.ground && movers.has(body.ground)) {
      body.x += body.ground.ddx;
      body.y += body.ground.ddy;
    }
  }

  // Steering

  function wakeUp() {
    awake = true;
    steering = true;
    character.wake();
  }

  function press(hold: Hold, repeat = false) {
    if (hold === "up") {
      if (!repeat && !held.up) {
        const portal = portalHere();
        if (portal) return enter(portal);
        input.jumpPressed = true;
      }
      held.up = true;
      input.jumpHeld = true;
    } else {
      if (hold === "jumpHeld" && !repeat && !input.jumpHeld) input.jumpPressed = true;
      if (hold === "down" && !repeat && !input.down) input.downPressed = true;
      input[hold] = true;
    }
  }

  function release(hold: Hold) {
    if (hold === "up") held.up = input.jumpHeld = false;
    else input[hold] = false;
  }

  function onKeyDown(event: KeyboardEvent) {
    const hold = keys[event.code];
    if (!hold || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(busy)) return;
    if (event.code === "Space" && target?.closest(pressable)) return;
    if (!awake && !waking.has(event.code)) return;
    // Scrolled away from the character: keys scroll the page as usual.
    if (!inView(false) || entering) return;
    event.preventDefault();
    wakeUp();
    press(hold, event.repeat);
  }

  function onKeyUp(event: KeyboardEvent) {
    const hold = keys[event.code];
    if (hold) release(hold);
  }

  function releaseAll() {
    Object.assign(input, noInput);
    held.up = false;
  }

  function onPad(event: PointerEvent) {
    const button = (event.target as Element).closest<HTMLElement>("[data-hold]");
    if (!button) return;
    const hold = button.dataset.hold as Hold;
    if (event.type === "pointerdown") {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      wakeUp();
      press(hold);
    } else release(hold);
  }

  /** Clicking or tapping the character (but not a link under it) gets a wave, and on touch screens the buttons. */
  function onPointerUp(event: PointerEvent) {
    if (event.button > 0 || !(event.target instanceof Element) || event.target.closest(".platformer-pad")) return;
    const x = event.pageX;
    const y = event.pageY;
    const onCharacter = Math.abs(x - body.x) < t.halfWidth * 1.6 && y < body.y + 4 && y > body.y - t.height * 1.1;
    if (!onCharacter || event.target.closest(`${pressable}, ${busy}`)) return;
    character.greet();
    waves++;
    if (body.ground) body.vy = 0;
    if (event.pointerType === "touch") pad.hidden = !pad.hidden;
  }

  /** The visitor scrolled the page themselves, not the camera keeping up with them. */
  function onScroll() {
    if (Math.abs(scrollY - ownScroll) < 2) return;
    ownScroll = scrollY;
    // Scrolling hands the character back to the page: it comes along into view again.
    steering = false;
    awake = false;
    releaseAll();
    setUnderfoot(null);
    clearTimeout(settle);
    settle = window.setTimeout(() => {
      if (!awake && !inView(true)) arrive(!calm);
      if (!inView(false)) pad.hidden = true;
    }, 180);
  }

  /** Lets the visitor change the name on their tag. */
  function rename() {
    if (renaming) return;
    renaming = true;
    releaseAll();
    void askName({ colors: colorsOf(identity.appearance), calm, name: identity.name, signal: leaving.signal }).then((name) => {
      renaming = false;
      if (!name || name === identity.name) return;
      identity.name = name;
      saveIdentity(identity);
      tag.textContent = name;
      room?.update(info());
    });
  }

  /** Tells the room where the character is and what it's up to. */
  function share() {
    if (!room || !spawned) return;
    if (body.ground) anchor = body.ground.el ?? null;
    const rest = character.rest;
    room.send({
      ...anchors.toShared(body.x, body.y, anchor),
      vx: body.vx / t.height,
      vy: body.ground ? 0 : body.vy / t.height,
      f: body.facing,
      g: !!body.ground,
      mood: character.mood,
      rest: rest?.kind ?? null,
      play: awake,
      wave: waves,
      arrive: arrivals,
      knock: knocks,
      how: lastTry.how,
      line: lastTry.line,
      fret: character.fret,
    });
  }

  // Doorways

  /** Still hanging about by a door: the only place tries at it show on the face. */
  function byDoor() {
    return portals.some((each) => body.x > each.left - t.halfWidth * 3 && body.x < each.right + t.halfWidth * 3 && Math.abs(body.y - each.bottom) < t.height * 0.6);
  }

  function portalHere(): Portal | null {
    if (!body.ground) return null;
    return portals.find((portal) => body.x > portal.left && body.x < portal.right && Math.abs(body.y - portal.bottom) < t.height * 0.5) ?? null;
  }

  function enter(portal: Portal) {
    tryDoor(portal, true);
  }

  /**
   * One more try at a locked door. At the door, the character knocks, tries the handle or shoves,
   * then says something; from elsewhere (the door was clicked) it only says something.
   */
  function tryDoor(portal: Portal, atDoor: boolean) {
    const attempt = door.next();
    const kind = attempt.count === 1 ? "knock" : tries[Math.floor(Math.random() * tries.length)]!;
    knocks++;
    lastTry = { how: atDoor ? kind : null, line: attempt.line };
    speech.clear();
    if (!atDoor) return say(attempt.text);
    // Stand to one side of the middle, so the reaching hand meets the door.
    const middle = (portal.left + portal.right) / 2;
    const x = middle - body.facing * Math.min((portal.right - portal.left) * 0.3, t.halfWidth * 1.5);
    entering = { portal, x, time: 0, text: attempt.text };
    releaseAll();
    character.attempt(kind);
    rattle(portal.el, kind);
  }

  function say(text: string) {
    const seconds = readingTime(text);
    speech.say(text, seconds);
    if (isSung(text)) character.sing(seconds);
  }

  /** Tells a door it was tried, so it can rattle. The door stays shut. */
  function rattle(el: HTMLElement, kind: Try) {
    el.dispatchEvent(new CustomEvent("portal:try", { detail: { kind } }));
  }

  /** Steps up to the door while trying it, then says something and hands control back. */
  function doorway(dt: number) {
    if (!entering) return;
    entering.time += dt;
    body.vx = 0;
    body.x += (entering.x - body.x) * Math.min(1, dt * 10);
    if (entering.time >= tryLength) {
      say(entering.text);
      entering = null;
    }
  }

  /** Clicking the door counts as a try too: from the door if the character is there, otherwise from wherever it is. */
  function onClick(event: MouseEvent) {
    const el = event.target instanceof Element ? event.target.closest<HTMLElement>(world.portals) : null;
    const portal = el && portals.find((each) => each.el === el);
    if (!portal || entering || renaming) return;
    if (portalHere() === portal) tryDoor(portal, true);
    else if (inView(false)) {
      rattle(portal.el, "knock");
      tryDoor(portal, false);
    } else rattle(portal.el, "knock");
  }

  // Feedback

  function react(events: Events) {
    character.react(events);
    if (events.jumped || events.doubleJumped) puff(body.x, body.y, events.doubleJumped ? 3 : 2);
    if (events.landed && events.landed > 500) puff(body.x, body.y, Math.min(6, Math.round(events.landed / 300)));
    if (events.bounced) sparkle(body.x, body.y);
    const surface = events.stepped;
    if (surface?.el) {
      setUnderfoot(surface.el);
      // Instruments play on every landing, but not again and again from one step.
      const instrument = awake ? surface.presses : undefined;
      const now = performance.now();
      if (instrument && now - (pressed.get(instrument) ?? -Infinity) > pressDebounce) {
        pressed.set(instrument, now);
        instrument.click();
        float(body.x, body.y - t.height * 1.2, "♪");
      }
    } else if (events.jumped || events.doubleJumped || (!body.ground && !events.bounced)) setUnderfoot(null);
  }

  function setUnderfoot(el: Element | null) {
    const next = awake ? el : null;
    if (next === underfoot) return;
    underfoot?.removeAttribute("data-underfoot");
    underfoot = next;
    underfoot?.setAttribute("data-underfoot", "");
  }

  function particle(className: string, x: number, y: number, text = "") {
    if (calm || layer.childElementCount > 40) return;
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.addEventListener("animationend", () => el.remove());
    layer.append(el);
    return el;
  }

  function puff(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const el = particle("platformer-dust", x + (i - (count - 1) / 2) * t.halfWidth, y);
      el?.style.setProperty("--drift", `${(i - (count - 1) / 2) * 14}px`);
    }
  }

  function sparkle(x: number, y: number) {
    for (const angle of [-60, -30, 0, 30, 60]) particle("platformer-spark", x, y)?.style.setProperty("--angle", `${angle}deg`);
  }

  function float(x: number, y: number, text: string) {
    particle("platformer-note", x, y, text);
  }

  // Camera: keeps a character the visitor is steering in view, and never pulls the page back to it.

  function camera(dt: number) {
    if (!steering) return;
    const top = scrollY + innerHeight * 0.25;
    const bottom = scrollY + innerHeight * 0.7;
    const target = body.y - t.height < top ? body.y - t.height - innerHeight * 0.25 : body.y > bottom ? body.y - innerHeight * 0.7 : scrollY;
    const next = calm ? target : scrollY + (target - scrollY) * Math.min(1, dt * 7);
    if (Math.abs(next - scrollY) < 0.5) return;
    scrollTo({ top: next, behavior: "instant" });
    ownScroll = scrollY;
  }

  /** Left alone long enough, the character finds somewhere to sit, lean or lie down. */
  function rest(dt: number) {
    if (entering || !body.ground) return;
    if (character.wantsRest) {
      const spot = findRest(body, surfaces, t);
      character.lieDown(spot);
    }
    const spot = character.rest;
    if (!spot) return;
    body.facing = spot.facing;
    body.x += (spot.x - body.x) * Math.min(1, dt * 5);
  }

  // The loop

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (dirty) remeasure();
    followMovers();
    doorway(dt);

    spare += dt;
    const width = document.documentElement.clientWidth;
    while (spare >= tick) {
      spare -= tick;
      react(step(body, entering ? noInput : input, surfaces, width, t, tick));
      input.jumpPressed = false;
      input.downPressed = false;
    }

    rest(dt);
    camera(dt);
    // The arrow over the door, unless the character is busy at it or has something to say.
    const portal = !entering && speech.element.hidden && portalHere();
    hint.hidden = !portal;
    if (portal) hint.style.transform = `translate(${(portal.left + portal.right) / 2}px, ${portal.top}px)`;

    character.fret = byDoor() ? door.fret : 0;
    if (inView(false) || steering) {
      character.update(body, t, dt, input.left || input.right || input.jumpHeld || held.up || input.down);
      const [x, y] = character.head(body.facing);
      if (character.says) float(body.x + x + t.halfWidth * body.facing, body.y + y, character.says);
      character.draw(body, t);
      character.place(body.x, body.y);
      tag.style.transform = `translate(${body.x + x * 0.3}px, ${body.y + y - t.height * 0.08}px)`;
      tag.style.opacity = String(character.presence);
    }
    speech.frame(dt, body.x, body.y + character.head(body.facing)[1] - t.height * 0.08, inView(false) || steering);
    remotes.frame(dt, t, surfaces);
    share();
  }

  function drawDebug() {
    if (!debug) return;
    layer.querySelector(".platformer-debug")?.remove();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("platformer-debug");
    svg.setAttribute("width", String(document.documentElement.scrollWidth));
    svg.setAttribute("height", String(document.documentElement.scrollHeight));
    for (const surface of surfaces) {
      let d = "";
      surface.tops.forEach((y, i) => {
        if (Number.isNaN(y)) return;
        const gap = i === 0 || Number.isNaN(surface.tops[i - 1]!);
        d += `${gap ? "M" : "L"}${(surface.x0 + i * surface.step).toFixed(1)} ${y.toFixed(1)}`;
      });
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      if (surface.undersides) path.classList.add("solid");
      svg.append(path);
    }
    layer.prepend(svg);
  }

  // With ?platforms, tests and tinkering can reach in.
  if (debug) Object.assign(window, { platformer: { get body() { return body; }, place: (x: number, y: number) => Object.assign(body, { x, y, vy: 0, ground: null }), character, rest: () => findRest(body, surfaces, t) } });

  // Wiring

  const observer = new ResizeObserver(() => (dirty = true));
  observer.observe(document.documentElement);
  const markDirty = () => (dirty = true);
  void document.fonts?.ready.then(markDirty);
  const padEvents = ["pointerdown", "pointerup", "pointercancel"] as const;

  addEventListener("keydown", onKeyDown);
  addEventListener("keyup", onKeyUp);
  addEventListener("blur", releaseAll);
  addEventListener("resize", markDirty);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("pointerup", onPointerUp, { passive: true });
  tag.addEventListener("click", rename);
  document.addEventListener("load", markDirty, true);
  document.addEventListener("click", onClick);
  for (const type of padEvents) pad.addEventListener(type, onPad);
  frame = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    observer.disconnect();
    removeEventListener("keydown", onKeyDown);
    removeEventListener("keyup", onKeyUp);
    removeEventListener("blur", releaseAll);
    removeEventListener("resize", markDirty);
    removeEventListener("scroll", onScroll);
    removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("load", markDirty, true);
    document.removeEventListener("click", onClick);
    leaving.abort();
    room?.leave();
    remotes.destroy();
    setUnderfoot(null);
    layer.remove();
    pad.remove();
  };
}
