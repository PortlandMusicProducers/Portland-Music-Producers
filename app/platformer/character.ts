import type { Colors } from "./appearance";
import type { Try } from "./lockedDoor";
import type { Body, Events, Tuning } from "./physics";
import type { Rest } from "./rest";

/** The character is drawn in units: about 48 tall, feet at 0. Canvas size around the feet, in units. */
const box = { width: 112, height: 112, feetY: 88 };
const units = 48;

export type Mood = "awake" | "dancing" | "resting" | "sleeping";

type Point = [number, number];
/** A limb's angle from straight down (positive swings forward) and how much its middle joint bends. */
type Joint = [angle: number, bend: number];
type Pose = { hipY: number; lean: number; legs: [Joint, Joint]; arms: [Joint, Joint]; tilt: number; view: number };

/** Seconds one try at a door takes. */
export const tryLength = 0.95;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A small person in chunky headphones, drawn from simple flat shapes in the site palette.
 * Standing, they turn three-quarters toward you; moving, they turn side-on in the direction
 * they go. They squash and stretch, swing their arms, blink and glance around, wave when
 * clicked, dance when left alone, then find somewhere to rest and doze off.
 */
export class Character {
  /** Moves with the character. Never takes clicks, so links under it keep working. */
  readonly element = document.createElement("div");
  private canvas = document.createElement("canvas");
  private context = this.canvas.getContext("2d")!;
  private unit = 1;
  private ratio = 1;
  private squash = { x: 1, y: 1, vx: 0, vy: 0 };
  private turn = 1;
  /** 0 facing you, 1 side-on. */
  private view = 0.3;
  private walk = 0;
  private spin = 0;
  private time = 0;
  private blink = 0;
  private nextBlink = 2;
  private glance = 0;
  private nextGlance = 4;
  private idle = 0;
  private beat = 0;
  private snore = 0;
  private ouch = 0;
  private wave = 0;
  /** Trying a door: which way, and for how long so far. */
  private trying: { kind: Try; time: number } | null = null;
  /** Seconds left of singing, which is danced to. */
  private singing = 0;
  /** How fed up it is, 0 to 1: set from outside, eased into the face and posture. */
  fret = 0;
  private fretShown = 0;
  private saying: string | null = null;
  private resting: Rest | null = null;
  /** Eases from standing (0) into the resting pose (1). */
  private settle = 0;
  /** 1 when fully here, 0 when gone through a doorway. */
  presence = 1;
  /** Someone else's character, whose mood comes from them rather than from how long it has stood still. */
  private remote = false;

  constructor(private colors: Colors, private calm: boolean) {
    this.element.className = "platformer-character";
    this.element.append(this.canvas);
  }

  /** Sizes the drawing for a character this many pixels tall. */
  resize(height: number) {
    this.unit = height / units;
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    const width = box.width * this.unit;
    const tall = box.height * this.unit;
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(tall * this.ratio);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${tall}px`;
  }

  get mood(): Mood {
    if (this.resting) return this.idle > 22 ? "sleeping" : "resting";
    if (this.singing > 0 && !this.calm) return "dancing";
    return this.idle > 6 && !this.calm ? "dancing" : "awake";
  }

  /** Left alone long enough that it is time to find somewhere to rest. */
  get wantsRest() {
    return !this.resting && this.idle > (this.calm ? 8 : 14);
  }

  get rest() {
    return this.resting;
  }

  /** Starts resting in the given way. Waking up ends it. */
  /** For someone else's character: shows the mood and way of resting they report. */
  follow(mood: Mood, rest: Rest["kind"] | null, facing: 1 | -1) {
    this.remote = true;
    if (mood === "awake") {
      this.idle = 0;
      this.resting = null;
    } else if (mood === "dancing") {
      this.resting = null;
      this.idle = Math.max(this.idle, 6.5);
    } else {
      if (this.resting?.kind !== (rest ?? "sit")) this.resting = { kind: rest ?? "sit", facing, x: 0 };
      this.idle = mood === "sleeping" ? Math.max(this.idle, 23) : Math.min(Math.max(this.idle, 8), 21);
    }
  }

  lieDown(rest: Rest) {
    this.resting = rest;
  }

  /** A note now and then while dancing, or a z while asleep, to float above the character. */
  get says() {
    return this.saying;
  }

  /** Where the head is, in pixels from the feet, for things that float from it. */
  head(facing: 1 | -1): Point {
    if (this.resting?.kind === "lie" && this.settle > 0.5) return [-facing * 20 * this.unit, -12 * this.unit];
    const low = this.resting ? 11 * this.settle : 0;
    return [facing * 3 * this.unit, -(48 - low) * this.unit];
  }

  /** Reacts to what the body just did. */
  react(events: Events) {
    if (events.jumped || events.bounced) this.kick(-0.2, 0.32);
    if (events.doubleJumped) {
      this.kick(-0.12, 0.2);
      if (!this.calm) this.spin = 1;
    }
    if (events.landed && !events.bounced) {
      const hard = Math.min(events.landed / 1600, 1);
      this.kick(0.28 * hard + 0.05, -0.45 * hard - 0.08);
    }
    if (events.bonked && events.bonked > 200) {
      this.kick(-0.2, 0.12);
      this.ouch = 0.4;
    }
    if (events.jumped || events.doubleJumped || events.landed || events.bonked) this.wake();
  }

  wake() {
    this.idle = 0;
    this.resting = null;
    this.singing = 0;
  }

  /** Knocks on, tries the handle of, or shoves a door in front of it, for about a second. */
  attempt(kind: Try) {
    this.wake();
    this.trying = { kind, time: 0 };
  }

  /** Dances along for this many seconds, or until it moves. */
  sing(seconds: number) {
    this.wake();
    this.trying = null;
    this.singing = seconds;
  }

  /** A wave hello. */
  greet() {
    this.wake();
    this.wave = 1.6;
  }

  private kick(x: number, y: number) {
    this.squash.vx += x * 14;
    this.squash.vy += y * 14;
  }

  update(body: Body, t: Tuning, dt: number, active: boolean) {
    this.time += dt;
    const speed = Math.abs(body.vx) / t.run;
    const moving = speed > 0.05 || !body.ground;
    if (moving || active || this.wave > 0 || this.trying) this.wake();
    else if (!this.remote) this.idle += dt;

    const stretch = body.ground ? 0 : Math.max(-0.12, Math.min(0.18, (-body.vy / t.jump) * 0.16));
    const s = this.squash;
    s.vx += ((1 - stretch * 0.6 - s.x) * 260 - s.vx * 14) * dt;
    s.vy += ((1 + stretch - s.y) * 260 - s.vy * 14) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    const mood = this.mood;
    const view = moving || this.resting || this.trying ? 1 : mood === "dancing" ? 0 : this.wave > 0 ? 0.12 : 0.3;
    this.view += (view - this.view) * Math.min(1, dt * 9);
    this.turn += (body.facing - this.turn) * Math.min(1, dt * 18);
    this.settle = this.resting ? Math.min(1, this.settle + dt * 2.5) : Math.max(0, this.settle - dt * 6);
    this.walk = body.ground && speed > 0.05 ? this.walk + dt * (7 + speed * 7) : this.walk;
    this.spin = Math.max(0, this.spin - dt * 2.6);
    this.ouch = Math.max(0, this.ouch - dt);
    this.wave = Math.max(0, this.wave - dt);
    this.singing = Math.max(0, this.singing - dt);
    this.fretShown += (this.fret - this.fretShown) * Math.min(1, dt * 3);
    if (this.trying && (this.trying.time += dt) > tryLength) this.trying = null;

    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0.14;
      this.nextBlink = 1.8 + Math.random() * 3.5;
    }
    this.blink = Math.max(0, this.blink - dt);
    this.nextGlance -= mood === "awake" && !moving ? dt : 0;
    if (this.nextGlance <= 0) {
      this.glance = 0.9;
      this.nextGlance = 3 + Math.random() * 5;
    }
    this.glance = Math.max(0, this.glance - dt);

    const before = Math.floor(this.beat);
    this.beat = mood === "dancing" ? this.beat + dt * 1.8 : 0;
    this.saying = Math.floor(this.beat) > before && before % 2 === 1 ? (Math.random() < 0.5 ? "♪" : "♫") : null;
    this.snore = mood === "sleeping" ? this.snore + dt : 0;
    if (this.snore > 1.8) {
      this.snore = 0;
      this.saying = "z";
    }
  }

  /** The pose for this moment, blended into the resting pose as the character settles. */
  private pose(body: Body, t: Tuning): Pose {
    const speed = Math.min(Math.abs(body.vx) / t.run, 1);
    const stride = 0.4 + 0.6 * speed;
    const airborne = !body.ground;
    const dance = this.mood === "dancing" ? Math.sin(this.beat * Math.PI) : 0;
    const flail = Math.sin(this.time * 22);
    let pose: Pose = {
      hipY: -16,
      lean: 0,
      legs: [[-0.04, 0], [0.04, 0]],
      arms: [[-0.08, 0.2], [0.1, 0.25]],
      tilt: this.glance > 0 ? -0.08 : 0,
      view: this.view,
    };
    if (airborne) {
      const rising = body.vy < 0;
      pose.legs = rising ? [[-0.3, -0.5], [0.95, -1.5]] : [[-0.35, -0.3], [0.35, -0.25]];
      pose.arms = rising ? [[2.3, 0.3], [2.7, 0.2]] : [[-1.8 - 0.25 * flail, 0.5], [1.8 + 0.25 * flail, 0.5]];
      pose.tilt = rising ? -0.1 : 0.05;
    } else if (speed > 0.05) {
      const phase = this.walk;
      pose.hipY = -16 - Math.abs(Math.sin(phase)) * 1.2 * speed;
      pose.lean = ((body.vx * body.facing) / t.run) * 0.16;
      pose.legs = [
        [Math.sin(phase) * 0.7 * stride, -Math.max(0, Math.cos(phase)) * 1.1 * stride],
        [Math.sin(phase + Math.PI) * 0.7 * stride, -Math.max(0, Math.cos(phase + Math.PI)) * 1.1 * stride],
      ];
      pose.arms = [
        [Math.sin(phase + Math.PI) * 0.8 * stride, 0.5 + 0.5 * speed],
        [Math.sin(phase) * 0.8 * stride, 0.5 + 0.5 * speed],
      ];
    } else if (this.mood === "dancing") {
      pose.hipY = -16 + Math.abs(dance) * 1.6;
      pose.legs = [[-0.12, -0.5 * Math.abs(dance)], [0.12, -0.5 * Math.abs(dance)]];
      pose.arms = [[0.6 - 0.5 * dance, 1.2], [2.5 + 0.45 * dance, 0.4]];
      pose.tilt = dance * 0.14;
    }
    if (this.wave > 0) pose.arms[1] = [2.85, -0.5 - 0.5 * Math.sin(this.time * 16)];
    if (this.trying) pose = this.tryPose(pose, this.trying.kind, this.trying.time);
    // Fed up: the head hangs a little and the arms droop when standing about.
    const fret = this.fretShown;
    if (fret > 0.01 && !this.resting) {
      pose.tilt += 0.12 * fret;
      if (!airborne && speed <= 0.05 && this.mood !== "dancing" && !this.trying && this.wave <= 0) pose.arms = [[-0.02, 0.1], [0.02, 0.12]];
    }
    if (this.settle > 0 && this.resting) pose = blend(pose, this.restPose(this.resting.kind), ease(this.settle));
    return pose;
  }

  /** Reaching for the door: knuckles rapping, a hand rattling the handle, or a shoulder to it. */
  private tryPose(pose: Pose, kind: Try, time: number): Pose {
    const reach = Math.min(1, time / 0.15) * Math.min(1, (tryLength - time) / 0.15);
    let arms = pose.arms;
    let lean = pose.lean;
    let legs = pose.legs;
    if (kind === "knock") {
      arms = [pose.arms[0], [1.75, 0.6 + 1.1 * Math.max(0, Math.sin(time * 21))]];
      lean = -0.04;
    } else if (kind === "handle") {
      const jiggle = Math.sin(time * 34);
      arms = [pose.arms[0], [1.15 + 0.08 * jiggle, 0.35 + 0.15 * jiggle]];
      lean = 0.08 + 0.03 * jiggle;
    } else {
      const push = Math.max(0, Math.sin(time * 7));
      arms = [[1.35, 0.5], [1.5, 0.35]];
      lean = 0.1 + 0.18 * push;
      legs = [[-0.45 - 0.15 * push, 0], [0.2, -0.15]];
    }
    return blend(pose, { ...pose, arms, lean, legs }, reach);
  }

  private restPose(kind: Rest["kind"]): Pose {
    const breathe = Math.sin(this.time * 1.6) * 0.03;
    const swing = Math.sin(this.time * 2.2) * 0.25;
    const asleep = this.mood === "sleeping";
    if (kind === "dangle") return { hipY: -3.5, lean: -0.05, legs: [[1.5, -1.5 + swing], [1.45, -1.45 - swing]], arms: [[-0.55, -0.1], [-0.45, -0.1]], tilt: asleep ? 0.3 : 0.05, view: 1 };
    if (kind === "lean") return { hipY: -4.5, lean: -0.32 + breathe, legs: [[1.75, -1.1], [1.6, -1.35]], arms: [[0.9, 0.9], [1.1, 1.0]], tilt: asleep ? 0.35 : -0.05, view: 1 };
    if (kind === "lie") return { hipY: -16, lean: breathe, legs: [[0.05, -0.1], [-0.05, 0]], arms: [[1.2, 1.7], [1.0, 1.8]], tilt: 0, view: 1 };
    // Sitting on the ground: one leg out, one knee up, a hand on the knee and one propped behind.
    return { hipY: -2.5, lean: -0.12 + breathe, legs: [[2.3, -2.2], [1.55, 0.05]], arms: [[-0.6, 0.2], [1.5, 0.5]], tilt: asleep ? 0.4 : 0.05, view: 1 };
  }

  draw(body: Body, t: Tuning) {
    const c = this.context;
    const s = this.unit * this.ratio;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.presence <= 0) return;
    c.setTransform(s, 0, 0, s, (box.width / 2) * s, box.feetY * s);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.globalAlpha = this.presence;

    const { ink, paper, headphones, cushions, shirt, trousers, skin, hair, blush } = this.colors;
    const pose = this.pose(body, t);
    const side = pose.view;
    const mood = this.mood;
    const asleep = mood === "sleeping";
    const speed = Math.min(Math.abs(body.vx) / t.run, 1);
    const airborne = !body.ground;
    const rising = airborne && body.vy < 0;
    const scared = airborne && body.vy > t.terminal * 0.7;
    const lying = this.resting?.kind === "lie" ? ease(this.settle) : 0;
    const outline = 1.4;

    /** A limb as a thick rounded stroke with an ink outline. */
    const limb = (points: Point[], width: number, color: string) => {
      for (const [stroke, w] of [[ink, width + outline * 2], [color, width]] as const) {
        c.strokeStyle = stroke;
        c.lineWidth = w;
        c.beginPath();
        points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
      }
    };
    /** Two segments from a joint. Forward swings show fully side-on and only a little facing you. */
    const bend = (from: Point, [angle, flex]: Joint, upper: number, lower: number, splay: number): [Point, Point, Point] => {
      const depth = lerp(0.35, 1, side);
      const spread = splay * (1 - side);
      const middle: Point = [from[0] + Math.sin(angle) * upper * depth + spread, from[1] + Math.cos(angle) * upper];
      const end: Point = [middle[0] + Math.sin(angle + flex) * lower * depth + spread * 0.5, middle[1] + Math.cos(angle + flex) * lower];
      return [from, middle, end];
    };
    const shape = (fill: string, draw: () => void) => {
      c.fillStyle = fill;
      c.strokeStyle = ink;
      c.lineWidth = outline;
      c.beginPath();
      draw();
      c.fill();
      c.stroke();
    };

    c.save();
    const grow = 0.8 + 0.2 * this.presence;
    c.scale(this.squash.x * grow, this.squash.y * grow);
    if (this.spin > 0) {
      c.translate(0, -24);
      c.rotate(-(1 - this.spin) * Math.PI * 2);
      c.translate(0, 24);
    }
    c.scale(Math.abs(this.turn) < 0.2 ? 0.2 * Math.sign(this.turn || 1) : this.turn, 1);
    if (lying > 0) {
      // Lying on their back: the whole figure tips over, head away from where they faced.
      c.translate(24 * lying, -4.6 * lying);
      c.rotate((-Math.PI / 2) * lying);
    }

    // The side nearer the camera is the character's right side, so facing right (the canvas is
    // mirrored for left) it sits toward screen-left, with the far side toward screen-right behind it.
    const lateral = (near: boolean) => (near ? -1 : 1);
    const hipX = (near: boolean) => lateral(near) * lerp(2.7, 0.6, side);
    const torsoWidth = lerp(12.5, 9, side);
    const leg = (near: boolean) => {
      const points = bend([hipX(near), pose.hipY], pose.legs[near ? 1 : 0], 8, 8, lateral(near) * 0.6);
      limb(points, 4.4, trousers);
      const [fx, fy] = points[2];
      // Shoes point the way they face, or out toward you when facing you.
      shape(ink, () => c.ellipse(fx + lerp(0, 1.6, side), fy + 0.3, lerp(2.2, 3.1, side), 1.7, 0, 0, Math.PI * 2));
    };
    const torso = (draw: () => void) => {
      c.save();
      c.translate(0, pose.hipY);
      c.rotate(pose.lean);
      draw();
      c.restore();
    };
    const arm = (near: boolean) =>
      torso(() => {
        const shoulder: Point = [lateral(near) * lerp(torsoWidth / 2 - 0.8, 0.4, side), -13];
        const [from, elbow, hand] = bend(shoulder, pose.arms[near ? 1 : 0], 6.5, 6, lateral(near) * 1.6);
        limb([from, elbow, hand], 3.2, skin);
        limb([from, [lerp(from[0], elbow[0], 0.75), lerp(from[1], elbow[1], 0.75)]], 4.2, shirt);
        shape(skin, () => c.arc(hand[0], hand[1], 1.9, 0, Math.PI * 2));
      });

    arm(false);
    leg(false);
    torso(() => {
      // Trousers at the waist, then the shirt.
      shape(trousers, () => c.roundRect(-torsoWidth / 2 + 0.4, -3.5, torsoWidth - 0.8, 5.5, 2));
      shape(shirt, () => c.roundRect(-torsoWidth / 2, -15.5, torsoWidth, 13.5, [5, 5, 3, 3]));
      shape(skin, () => c.roundRect(-1.6 + side * 0.6, -18, 3.2, 3, 1));
    });
    leg(true);

    // Head, with hair, a face turned the way they face, and headphones over both ears
    torso(() => {
      c.translate(side * 0.6, -24.5);
      c.rotate(pose.tilt);
      const r = 7.4;
      // Headphones, placed in 3D and turned with the head: ears a little behind its middle, the
      // band a half ring over the crown joining them. Facing you, the band hugs the top of the head;
      // side-on it is seen edge-on, running straight up from the ear.
      const yaw = (side * Math.PI) / 2;
      /** The ears, and the band between them, sit this far behind the middle of the head. */
      const behind = -1.6;
      const ear = behind * Math.sin(yaw);
      const span = (r + 0.9) * Math.cos(yaw);
      /** The band's middle line sits just outside the head; it is this thick and this wide front to back. */
      const reach = r - 0.7;
      const thick = 2;
      const wide = 3.8;
      const cup = (near: boolean) => {
        const x = ear + lateral(near) * span;
        // The cushion against the head, the shell on the outside.
        shape(cushions, () => c.ellipse(x, 0.4, lerp(2.2, 3.2, side), 4.9, 0, 0, Math.PI * 2));
        shape(headphones, () => c.ellipse(x + lateral(near) * 1.1 * Math.cos(yaw), 0.4, lerp(2.5, 2.8, side), 4.4, 0, 0, Math.PI * 2));
      };
      /**
       * The band: a ribbon over the crown from the top of one cup to the other, drawn as its middle
       * line for thickness plus its outer face for width, which is what shows when seen side-on.
       */
      const band = () => {
        const end = Math.asin(Math.min(1, 3.6 / reach));
        /**
         * A curve around the head at `forward` units in front of its middle (negative is behind),
         * on a sphere of the given radius, so the edges of the ribbon follow the round of the head.
         */
        const curve = (forward: number, radius: number, from: number, to: number): Point[] => {
          const ring = Math.sqrt(Math.max(0, radius * radius - forward * forward));
          const points: Point[] = [];
          for (let i = 0; i <= 8; i++) {
            const angle = from + ((to - from) * i) / 8;
            points.push([forward * Math.sin(yaw) - Math.cos(angle) * ring * Math.cos(yaw), -Math.sin(angle) * ring]);
          }
          return points;
        };
        // Each half separately, as side-on the two halves lie on top of one another. They overlap
        // a little at the crown, so they join without a seam.
        const halves = [
          [end, Math.PI / 2 + 0.2],
          [Math.PI / 2 - 0.2, Math.PI - end],
        ].map(([from, to]) => ({
          middle: curve(behind, reach, from!, to!),
          front: curve(behind + wide / 2, reach + thick / 2, from!, to!),
          back: curve(behind - wide / 2, reach + thick / 2, from!, to!),
        }));
        const face = ({ front, back }: (typeof halves)[number]) => {
          c.beginPath();
          front.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
          for (let i = back.length - 1; i >= 0; i--) c.lineTo(back[i]![0], back[i]![1]);
          c.closePath();
        };
        const line = ({ middle }: (typeof halves)[number]) => {
          c.beginPath();
          middle.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        };
        c.lineCap = "butt";
        c.lineJoin = "bevel";
        // All the outline first, then all the color, so no outline shows inside the band.
        for (const [color, grow] of [[ink, outline * 2], [headphones, 0]] as const) {
          c.strokeStyle = color;
          c.fillStyle = color;
          for (const half of halves) {
            c.lineWidth = thick + grow;
            line(half);
            c.stroke();
            face(half);
            c.fill();
            if (grow) {
              c.lineWidth = grow;
              c.stroke();
            }
          }
        }
        c.lineCap = "round";
        c.lineJoin = "round";
      };
      cup(false);

      shape(skin, () => c.arc(0, 0, r, 0, Math.PI * 2));
      // Hair: everything above the hairline, which sits lower at the back when side-on.
      c.save();
      c.beginPath();
      c.arc(0, 0, r + 0.8, 0, Math.PI * 2);
      c.clip();
      c.fillStyle = hair;
      c.beginPath();
      c.moveTo(-r - 2, lerp(-2.6, 3.5, side));
      c.lineTo(lerp(-2, -1, side), lerp(-3.4, -3, side));
      c.lineTo(r + 2, lerp(-2.6, -3.8, side));
      c.lineTo(r + 2, -r - 2);
      c.lineTo(-r - 2, -r - 2);
      c.closePath();
      c.fill();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = outline;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();

      // Face
      const face = lerp(0, 4.2, side);
      const gap = 5.4 * (1 - 0.55 * side);
      const look = this.glance > 0 ? -0.7 : lerp(0, 0.5, side) + speed * 0.3;
      const fret = this.fretShown;
      const lookY = airborne ? Math.max(-0.6, Math.min(0.8, body.vy / 900)) : 0.35 * fret;
      const closed = asleep || this.blink > 0;
      for (const [index, x] of [face - gap / 2, face + gap / 2].entries()) {
        const far = index === 1;
        const size = far ? 1 - 0.35 * side : 1;
        if (far && side > 0.85) continue;
        c.fillStyle = blush;
        c.globalAlpha = this.presence * 0.55 * (1 - 0.8 * fret);
        c.beginPath();
        c.arc(x + (far ? 0.6 : -0.6) * (1 - side), 2.2, 1.4 * size, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = this.presence;
        c.strokeStyle = ink;
        c.fillStyle = ink;
        c.lineWidth = 0.9;
        c.beginPath();
        if (this.ouch > 0) {
          c.moveTo(x - 1, -1.5);
          c.lineTo(x + 0.8, -0.5);
          c.lineTo(x - 1, 0.5);
          c.stroke();
        } else if (closed) {
          c.moveTo(x - 1.2 * size, -0.4);
          c.quadraticCurveTo(x, 0.7, x + 1.2 * size, -0.4);
          c.stroke();
        } else {
          if (fret > 0.08) {
            // Worried brows: the inner ends rise the more fed up it is.
            const inner = Math.sign(face - x) || 1;
            c.save();
            c.globalAlpha = this.presence * Math.min(1, (fret - 0.08) * 5);
            c.lineWidth = 0.95;
            c.lineCap = "round";
            c.beginPath();
            c.moveTo(x - inner * 1.3 * size, -2.5 + 0.35 * fret);
            c.lineTo(x + inner * 1.1 * size, -2.7 - 0.9 * fret);
            c.stroke();
            c.restore();
            c.beginPath();
          }
          c.ellipse(x + look * 0.5, -0.6 + lookY, (scared ? 1.3 : 1.05) * size, (scared ? 1.6 : 1.35) * size, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = paper;
          c.beginPath();
          c.arc(x + look * 0.5 + 0.35, -1 + lookY, 0.38 * size, 0, Math.PI * 2);
          c.fill();
        }
      }
      const mouth = face + side * 0.8;
      c.strokeStyle = ink;
      c.fillStyle = ink;
      c.lineWidth = 0.9;
      c.beginPath();
      if (scared) {
        c.ellipse(mouth, 3.6, 0.9, 1.2, 0, 0, Math.PI * 2);
        c.fill();
      } else if (asleep) {
        c.arc(mouth, 3.6, 0.7, 0, Math.PI * 2);
        c.stroke();
      } else if (fret > 0.5 && (mood === "dancing" || this.trying)) {
        // Belting it out, or straining at the door: a wide-open, downturned mouth.
        c.ellipse(mouth, 3.9, 1.1 + 0.3 * fret, 0.9 + 0.5 * fret + 0.25 * Math.abs(Math.sin(this.time * 9)), 0, 0, Math.PI * 2);
        c.fill();
      } else if (fret > 0.78) {
        // A wobbly line, about to crack.
        c.moveTo(mouth - 1.5, 3.7);
        for (let i = 1; i <= 6; i++) c.lineTo(mouth - 1.5 + i * 0.5, 3.7 + (i % 2 ? -0.45 : 0.15) + 0.15 * Math.sin(this.time * 14 + i));
        c.stroke();
      } else if (fret > 0.15) {
        // From a flat line into a frown.
        const curve = lerp(3.4, 2.2, (fret - 0.15) / 0.63);
        c.moveTo(mouth - 1.3, 3.5);
        c.quadraticCurveTo(mouth, curve, mouth + 1.3, 3.5);
        c.stroke();
      } else if (speed > 0.6 || rising || mood === "dancing" || this.wave > 0) {
        c.moveTo(mouth - 1.5, 3);
        c.arc(mouth, 3, 1.5, 0, Math.PI);
        c.closePath();
        c.fill();
      } else {
        c.moveTo(mouth - 1.3, 3.2);
        c.quadraticCurveTo(mouth, 4.4, mouth + 1.3, 3.2);
        c.stroke();
      }

      // Properly fed up: a bead of sweat runs down the forehead, over and over.
      if (fret > 0.5 && !asleep) {
        const run = (this.time * 0.7) % 1;
        const dx = face + gap / 2 + 2.4 - side * 1.2;
        const dy = -3 + run * 3.5;
        c.save();
        c.globalAlpha = this.presence * Math.min(1, (fret - 0.5) * 4) * (1 - run * run);
        c.fillStyle = paper;
        c.strokeStyle = ink;
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(dx, dy - 1.9);
        c.quadraticCurveTo(dx + 1.2, dy - 0.2, dx, dy + 0.5);
        c.quadraticCurveTo(dx - 1.2, dy - 0.2, dx, dy - 1.9);
        c.fill();
        c.stroke();
        c.restore();
      }

      // The near half of the band over the head, then the near cup over its end.
      // The band goes over the head, except where its far half dips behind it: everywhere but deep
      // inside the head, plus everywhere on the near side of it.
      c.save();
      c.beginPath();
      c.rect(-40, -40, 80, 80);
      c.arc(0, 0, r - 1.6, 0, Math.PI * 2, true);
      c.rect(-40, -40, 40 + ear + (wide / 2) * Math.sin(yaw) + thick, 80);
      c.clip();
      // And never standing off the head by more than its own thickness.
      c.beginPath();
      c.arc(0, 0, reach + thick / 2 + outline + 0.3, 0, Math.PI * 2);
      c.clip();
      band();
      c.restore();
      cup(true);
    });
    arm(true);

    c.restore();
    c.globalAlpha = 1;
  }

  /** Puts the canvas so the feet land on (x, y) in the page. */
  place(x: number, y: number) {
    this.element.style.transform = `translate3d(${x - (box.width / 2) * this.unit}px, ${y - box.feetY * this.unit}px, 0)`;
  }
}

const ease = (t: number) => t * t * (3 - 2 * t);

function blend(a: Pose, b: Pose, t: number): Pose {
  const joint = (x: Joint, y: Joint): Joint => [lerp(x[0], y[0], t), lerp(x[1], y[1], t)];
  return {
    hipY: lerp(a.hipY, b.hipY, t),
    lean: lerp(a.lean, b.lean, t),
    legs: [joint(a.legs[0], b.legs[0]), joint(a.legs[1], b.legs[1])],
    arms: [joint(a.arms[0], b.arms[0]), joint(a.arms[1], b.arms[1])],
    tilt: lerp(a.tilt, b.tilt, t),
    view: lerp(a.view, b.view, t),
  };
}
