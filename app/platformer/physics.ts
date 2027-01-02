import { highest, slopeAt, topAt, undersideAt, type Surface } from "./terrain";

/** How the character moves. Distances are pixels at a scale of 1; see tuning(). */
const base = {
  halfWidth: 9,
  height: 48,
  run: 390,
  accel: 2900,
  turn: 5200,
  decel: 3400,
  airAccel: 2100,
  airDecel: 700,
  gravity: 2700,
  /** Falling is heavier than rising, which feels snappier. */
  fallGravity: 1.55,
  /** Letting go of jump early cuts the jump short. */
  cutGravity: 2.6,
  /** A moment of hang time at the top of a held jump. */
  apexGravity: 0.55,
  apexBand: 110,
  terminal: 1500,
  jump: 900,
  doubleJump: 820,
  /** Jumps still work this long after walking off an edge, and this long before landing. */
  coyote: 0.1,
  buffer: 0.13,
  /** Rises this small are walked up. Anything taller only blocks if it is solid. */
  stepUp: 9,
  snapDown: 14,
  /** Falling or near the top of a jump, an edge this close below the feet is climbed onto. */
  ledge: 14,
  /** How far down a drop goes before edges can catch the character again. */
  dropDepth: 6,
  /** Surfaces with sides block when their top is this far above the feet, at most. */
  wallDepth: 30,
  /** The steepest slope walked up onto from another surface, as height per width. */
  steepest: 1.5,
};

export type Tuning = typeof base;

/** Sizes of the character itself. */
const body = ["halfWidth", "height", "stepUp", "snapDown", "ledge", "dropDepth", "wallDepth"] as const;
/** Speeds and heights of movement through the page. */
const motion = ["run", "accel", "turn", "decel", "airAccel", "airDecel", "gravity", "apexBand", "terminal", "jump", "doubleJump"] as const;

/**
 * Everything scales with the screen, so the page plays the same at any size. The character's own
 * size scales separately, so it can grow without jumping any higher through the page.
 */
export function tuning(scale: number, size = scale): Tuning {
  const result = { ...base };
  for (const key of motion) result[key] = base[key] * scale;
  for (const key of body) result[key] = base[key] * size;
  return result;
}

export type Body = {
  x: number;
  /** The feet. */
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  ground: Surface | null;
  coyote: number;
  buffer: number;
  jumps: number;
  /** While dropping, the height dropped from: nothing at or above it can be landed on. */
  dropFrom: number | null;
};

export type Input = { left: boolean; right: boolean; down: boolean; jumpHeld: boolean; jumpPressed: boolean; downPressed: boolean };
export const noInput: Input = { left: false, right: false, down: false, jumpHeld: false, jumpPressed: false, downPressed: false };

/** What happened during a step, for animation and sound. */
export type Events = {
  jumped?: boolean;
  doubleJumped?: boolean;
  /** Downward speed on landing. */
  landed?: number;
  bounced?: Surface;
  /** A new surface underfoot, by landing or walking onto it. */
  stepped?: Surface;
  bonked?: number;
};

export function spawnBody(x: number, y: number): Body {
  return { x, y, vx: 0, vy: 0, facing: 1, ground: null, coyote: 0, buffer: 0, jumps: 0, dropFrom: null };
}

const approach = (value: number, target: number, amount: number) =>
  value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);

/**
 * Advances the character by dt seconds. The world is the page: 0 to width, 0 to its height.
 * The same rules hold for every surface. Anything can be landed on from above and jumped up
 * through from below. Solid surfaces also have sides and an underside. Surfaces with sides,
 * like letters, block only near their top edge, where you would walk into them.
 */
export function step(body: Body, input: Input, surfaces: Surface[], width: number, t: Tuning, dt: number): Events {
  const events: Events = {};
  const feet = (x: number) => [x - t.halfWidth * 0.8, x, x + t.halfWidth * 0.8];

  body.buffer = input.jumpPressed ? t.buffer : Math.max(0, body.buffer - dt);
  body.coyote = body.ground ? t.coyote : Math.max(0, body.coyote - dt);
  if (body.dropFrom !== null && body.y > body.dropFrom + t.dropDepth) body.dropFrom = null;

  // Running
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) body.facing = dir > 0 ? 1 : -1;
  const turning = dir !== 0 && body.vx !== 0 && Math.sign(body.vx) !== dir;
  const rate = body.ground ? (dir ? (turning ? t.turn : t.accel) : t.decel) : dir ? t.airAccel : t.airDecel;
  body.vx = approach(body.vx, dir * t.run, rate * dt);

  // Dropping through what is underfoot, anything but the bottom of the page
  if (input.downPressed && body.ground?.el) {
    body.dropFrom = body.y;
    body.ground = null;
    body.coyote = 0;
    body.vy = 80 * (t.run / base.run);
  }

  // Jumping
  if (body.buffer > 0 && (body.ground || body.coyote > 0)) {
    body.vy = -t.jump;
    body.ground = null;
    body.coyote = 0;
    body.buffer = 0;
    body.jumps = 1;
    body.dropFrom = null;
    events.jumped = true;
  } else if (input.jumpPressed && !body.ground && body.jumps < 2) {
    body.vy = -t.doubleJump;
    body.jumps = 2;
    body.buffer = 0;
    body.dropFrom = null;
    events.doubleJumped = true;
  }

  // Moving sideways
  let nx = body.x + body.vx * dt;
  const clamped = Math.min(Math.max(nx, t.halfWidth), width - t.halfWidth);
  if (clamped !== nx) {
    events.bonked = Math.abs(body.vx);
    body.vx = 0;
    nx = clamped;
  }
  if (body.vx !== 0) {
    const lead = Math.sign(body.vx) * t.halfWidth;
    const head = body.y - t.height;
    const climbing = !body.ground && body.vy > -t.apexBand && body.dropFrom === null;
    for (const surface of surfaces) {
      const ahead = topAt(surface, nx + lead);
      if (!(ahead < body.y - t.stepUp)) continue;
      // Only an edge we are moving into, not one we are already beside or inside.
      const here = topAt(surface, body.x + lead);
      const solid = surface.undersides !== undefined;
      const overlapsAhead = solid ? undersideAt(surface, nx + lead) > head + 2 : !!surface.spec.sides && ahead > body.y - t.wallDepth;
      const overlapsHere = solid && !Number.isNaN(here) && here < body.y - t.stepUp && undersideAt(surface, body.x + lead) > head + 2;
      const entering = Number.isNaN(here) || here > ahead + t.stepUp;
      if (climbing && entering && ahead >= body.y - t.ledge) {
        body.y = ahead;
        continue;
      }
      if (!overlapsAhead || overlapsHere || (!solid && !entering)) continue;
      events.bonked = Math.abs(body.vx);
      body.vx = 0;
      nx = body.x;
      break;
    }
  }
  body.x = nx;

  // Standing, walking off, falling and landing
  if (body.ground) {
    // Stepping up onto something else only where it is walkable: not up the steep side of an arch, say.
    const ground = body.ground;
    const walkable = (surface: Surface, x: number, y: number) => surface === ground || y >= body.y - 1 || slopeAt(surface, x) < t.steepest;
    const hit = highest(surfaces, feet(body.x), body.y - t.stepUp, body.y + t.snapDown, walkable);
    if (hit) {
      if (hit.surface !== body.ground) events.stepped = hit.surface;
      body.y = hit.y;
      body.ground = hit.surface;
      body.vy = 0;
    } else {
      body.ground = null;
      body.jumps = 0;
    }
  } else {
    const gravity =
      body.vy > 0 ? t.fallGravity : !input.jumpHeld ? t.cutGravity : Math.abs(body.vy) < t.apexBand ? t.apexGravity : 1;
    body.vy = Math.min(body.vy + t.gravity * gravity * dt, t.terminal);
    const ny = body.y + body.vy * dt;
    // Nothing at or just below the height dropped from can catch the character, however many edges meet there.
    const lowest = body.dropFrom === null ? -Infinity : body.dropFrom + t.dropDepth * 0.5;
    const hit = body.vy > 0 ? highest(surfaces, feet(body.x), Math.max(body.y - 0.01, lowest), ny) : null;
    const ceiling = body.vy < 0 ? underside(surfaces, [body.x - t.halfWidth * 0.6, body.x + t.halfWidth * 0.6], ny - t.height, body.y - t.height) : NaN;
    if (!Number.isNaN(ceiling)) {
      body.y = ceiling + t.height;
      events.bonked = -body.vy;
      body.vy = 0;
    } else if (hit) {
      body.y = hit.y;
      body.dropFrom = null;
      events.landed = body.vy;
      events.stepped = hit.surface;
      if (hit.surface.spec.bounce) {
        body.vy = -t.jump * hit.surface.spec.bounce;
        body.jumps = 1;
        events.bounced = hit.surface;
      } else {
        body.vy = 0;
        body.ground = hit.surface;
        body.jumps = 0;
      }
    } else {
      // No ceiling at the top of the page: jumps can carry the character out of sight above it, and it falls back.
      body.y = ny;
    }
  }
  return events;
}

/** The lowest underside of a solid surface crossed between two heights, or NaN. */
function underside(surfaces: Surface[], xs: number[], yMin: number, yMax: number): number {
  let best = NaN;
  for (const surface of surfaces) {
    if (!surface.undersides || yMax < surface.top + surface.dy || yMin > surface.base + surface.dy) continue;
    for (const x of xs) {
      const y = undersideAt(surface, x);
      if (y >= yMin && y <= yMax && topAt(surface, x) < y && !(best >= y)) best = y;
    }
  }
  return best;
}
