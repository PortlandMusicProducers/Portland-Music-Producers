import { describe, expect, it } from "vitest";
import { randomAppearance } from "./appearance";
import { noInput, spawnBody, step, tuning, type Body, type Input } from "./physics";
import { colorAt } from "./measure";
import { findRest } from "./rest";
import { findSpawn } from "./spawn";
import { makeSurface, topAt, type Surface } from "./terrain";
import { homeWorld } from "./worlds/home";

const t = tuning(1);
const width = 2000;
const el = {} as Element;
const flat = (left: number, right: number, y: number, bounce?: number) =>
  makeSurface({ select: "test", edge: "box", bounce }, left, right - left, [y, y], el)!;
const block = (left: number, right: number, top: number, bottom: number) =>
  makeSurface({ select: "test", edge: "box", solid: true }, left, (right - left) / 10, Array(11).fill(top), el, 0, Array(11).fill(bottom))!;
/** A run of letters: tops in pixels every 2px, NaN between letters. */
const letters = (left: number, tops: number[]) => makeSurface({ select: "test", edge: "text", sides: true }, left, 2, tops, el)!;
const floor = makeSurface({ select: "", edge: "box" }, 0, width, [1000, 1000])!;

function run(body: Body, surfaces: Surface[], seconds: number, input: Partial<Input> = {}) {
  const events = [];
  for (let i = 0; i < seconds * 120; i++) {
    events.push(step(body, { ...noInput, ...input }, surfaces, width, t, 1 / 120));
    input.jumpPressed = false;
    input.downPressed = false;
  }
  return events;
}

function standing(x: number, surface: Surface) {
  const body = spawnBody(x, topAt(surface, x));
  body.ground = surface;
  return body;
}

describe("terrain", () => {
  it("interpolates between samples and is empty outside them", () => {
    const slope = makeSurface({ select: "", edge: "fill" }, 100, 10, [50, 40, NaN])!;
    expect(topAt(slope, 105)).toBe(45);
    expect(topAt(slope, 99)).toBeNaN();
    expect(topAt(slope, 118)).toBeNaN();
  });
});

describe("physics", () => {
  it("falls and lands on the first surface below", () => {
    const body = spawnBody(500, 100);
    const shelf = flat(400, 600, 600);
    run(body, [shelf, floor], 2);
    expect(body.y).toBe(600);
    expect(body.ground).toBe(shelf);
  });

  it("jumps up through a surface and lands on top of it", () => {
    const shelf = flat(400, 600, 920);
    const body = standing(500, floor);
    run(body, [shelf, floor], 1.5, { jumpPressed: true, jumpHeld: true });
    expect(body.ground).toBe(shelf);
  });

  it("jumps higher when the button is held", () => {
    const heights = [true, false].map((held) => {
      const body = standing(500, floor);
      let top = body.y;
      step(body, { ...noInput, jumpPressed: true, jumpHeld: held }, [floor], width, t, 1 / 120);
      for (let i = 0; i < 120; i++) {
        step(body, { ...noInput, jumpHeld: held }, [floor], width, t, 1 / 120);
        top = Math.min(top, body.y);
      }
      return 1000 - top;
    });
    expect(heights[0]).toBeGreaterThan(heights[1]! * 1.5);
  });

  it("jumps once more in the air, but not twice", () => {
    const body = standing(500, floor);
    const events = [
      ...run(body, [floor], 0.2, { jumpPressed: true, jumpHeld: true }),
      ...run(body, [floor], 0.1, { jumpPressed: true, jumpHeld: true }),
      ...run(body, [floor], 0.1, { jumpPressed: true, jumpHeld: true }),
    ];
    expect(events.filter((e) => e.jumped)).toHaveLength(1);
    expect(events.filter((e) => e.doubleJumped)).toHaveLength(1);
  });

  it("walks up small rises", () => {
    const body = standing(500, floor);
    const rise = flat(600, 800, 995);
    run(body, [rise, floor], 0.5, { right: true });
    expect(body.ground).toBe(rise);
  });

  it("walks under surfaces that aren't solid, however low", () => {
    const body = standing(500, floor);
    run(body, [flat(600, 800, 980), floor], 1, { right: true });
    expect(body.x).toBeGreaterThan(800);
  });

  it("is stopped by the side of a solid block, however tall", () => {
    const body = standing(500, floor);
    run(body, [block(600, 800, 700, 1000), floor], 1, { right: true });
    expect(body.x).toBeLessThan(600);
  });

  it("bumps its head on the underside of a solid block", () => {
    const body = standing(500, floor);
    const events = run(body, [block(400, 600, 880, 900), floor], 1, { jumpPressed: true, jumpHeld: true });
    expect(events.some((e) => e.bonked)).toBe(true);
    expect(body.ground).toBe(floor);
  });

  it("bounces off springy surfaces", () => {
    const body = spawnBody(500, 700);
    const events = run(body, [flat(400, 600, 800, 1.5), floor], 0.5);
    expect(events.some((e) => e.bounced)).toBe(true);
    expect(body.ground).toBeNull();
  });

  it("drops through every edge that meets at the same height", () => {
    // A photo's top lying exactly on the top of the band it sits in.
    const photo = flat(0, 1000, 600);
    const band = flat(0, 2000, 600);
    const below = flat(0, 2000, 800);
    const body = standing(500, photo);
    run(body, [photo, band, below, floor], 1, { downPressed: true });
    expect(body.ground).toBe(below);
  });

  it("drops through solid blocks, but never the bottom of the page", () => {
    const solid = block(400, 600, 600, 700);
    const onBlock = standing(500, solid);
    run(onBlock, [solid, floor], 0.5, { downPressed: true });
    expect(onBlock.ground).not.toBe(solid);
    expect(onBlock.y).toBeGreaterThan(600);
    const onFloor = standing(500, floor);
    run(onFloor, [floor], 0.5, { downPressed: true });
    expect(onFloor.ground).toBe(floor);
  });

  it("walks over low letters, is stopped by tall ones, and falls between them", () => {
    const low = Array(20).fill(995);
    const tall = Array(20).fill(975);
    const gap = Array(20).fill(NaN);
    // A low letter, a gap, then a letter taller than a step.
    const line = letters(600, [...low, ...gap, ...tall]);
    const body = standing(560, floor);
    const events = run(body, [line, floor], 1, { right: true });
    expect(events.some((e) => e.stepped === line)).toBe(true);
    expect(body.ground).toBe(floor);
    expect(body.x).toBeLessThan(680);
    // Jumping gets on top of it.
    run(body, [line, floor], 0.6, { right: true, jumpPressed: true, jumpHeld: true });
    run(body, [line, floor], 0.4);
    expect(body.ground === line || body.x > 720).toBe(true);
  });

  it("sizes the character separately from how far it moves", () => {
    const big = tuning(1, 2);
    expect(big.height).toBe(t.height * 2);
    expect(big.halfWidth).toBe(t.halfWidth * 2);
    expect(big.run).toBe(t.run);
    expect(big.jump).toBe(t.jump);
  });

  it("can jump above the top of the page, and falls back", () => {
    const top = flat(0, width, 60);
    const body = standing(500, top);
    let highestFeet = Infinity;
    for (let i = 0; i < 120; i++) {
      step(body, { ...noInput, jumpPressed: i === 0, jumpHeld: true }, [top, floor], width, t, 1 / 120);
      highestFeet = Math.min(highestFeet, body.y);
    }
    expect(highestFeet - t.height).toBeLessThan(0);
    run(body, [top, floor], 2);
    expect(body.ground).toBe(top);
  });

  it("walks under the steep side of an arch instead of climbing it", () => {
    // A quarter circle rising from the floor, like one band of the pink arches.
    const tops = Array.from({ length: 101 }, (_, i) => 1000 - Math.sqrt(Math.max(0, 200 ** 2 - (200 - i * 2) ** 2)));
    const band = makeSurface({ select: "test", edge: "fill" }, 600, 2, tops, el)!;
    const body = standing(560, floor);
    run(body, [band, floor], 1, { right: true });
    expect(body.ground).toBe(floor);
    expect(body.x).toBeGreaterThan(800);
  });

  it("stays within the page", () => {
    const body = standing(30, floor);
    run(body, [floor], 1, { left: true });
    expect(body.x).toBe(t.halfWidth);
  });
});

describe("spawning", () => {
  const view = { left: 0, top: 0, width: 1000, height: 1000 };

  it("stands somewhere in view, on a real surface", () => {
    const shelf = flat(100, 900, 500);
    const offscreen = flat(100, 900, 1500);
    for (let i = 0; i < 20; i++) {
      const spot = findSpawn([shelf, offscreen, floor], view, t)!;
      expect(spot.surface).toBe(shelf);
      expect(spot.y).toBe(500);
      expect(spot.x).toBeGreaterThan(view.width * 0.05);
      expect(spot.x).toBeLessThan(view.width * 0.95);
    }
  });

  it("picks different places", () => {
    const shelf = flat(100, 900, 500);
    const xs = new Set(Array.from({ length: 20 }, () => findSpawn([shelf], view, t)!.x));
    expect(xs.size).toBeGreaterThan(3);
  });

  it("never stands inside something solid", () => {
    const shelf = flat(0, 1000, 500);
    const solid = block(0, 800, 470, 520);
    for (let i = 0; i < 20; i++) {
      const spot = findSpawn([shelf, solid], view, t)!;
      // On top of the block is fine; on the shelf underneath it is not.
      expect(spot.surface === solid || spot.x > 800).toBe(true);
    }
  });

  it("gives up when nothing is in view", () => {
    expect(findSpawn([flat(0, 1000, 2000), floor], view, t)).toBeNull();
  });
});

describe("resting", () => {
  const always = () => 0;

  it("leans against something solid beside it, facing away", () => {
    const body = standing(600, floor);
    const rest = findRest(body, [block(620, 700, 940, 1000), floor], t, always);
    expect(rest).toMatchObject({ kind: "lean", facing: -1 });
  });

  it("sits on an edge with legs dangling, facing out", () => {
    const shelf = flat(400, 600, 800);
    const body = standing(590, shelf);
    const rest = findRest(body, [shelf, floor], t, always);
    expect(rest).toMatchObject({ kind: "dangle", facing: 1 });
    expect(rest.x).toBeLessThan(600);
  });

  it("lies down where there is room, and just sits where there isn't", () => {
    const wide = flat(0, 2000, 500);
    expect(findRest(standing(1000, wide), [wide], t, always).kind).toBe("lie");
    // Narrow, with drops on both sides close enough to dangle: never lies down.
    const narrow = flat(490, 510, 500);
    const kinds = new Set(Array.from({ length: 20 }, () => findRest(standing(500, narrow), [narrow, floor], t).kind));
    expect(kinds.has("lie")).toBe(false);
  });
});

describe("appearance", () => {
  it("keeps clothes and headphones apart from one another", () => {
    for (let i = 0; i < 50; i++) {
      const look = randomAppearance();
      expect(look.headphones).not.toBe(look.shirt);
      expect(look.trousers).not.toBe(look.shirt);
      expect(look.headphones).not.toBe("ink");
    }
  });

  it("never matches cushions to headphones", () => {
    for (let i = 0; i < 50; i++) {
      const { headphones, cushions } = randomAppearance();
      expect(cushions).not.toBe(headphones);
    }
  });

});

describe("what can be seen", () => {
  const yellow = "rgb(255, 195, 31)";
  const paper = "rgb(253, 250, 243)";
  // A yellow header, a yellow hero right under it, and a blue band under that.
  const backdrop = {
    page: paper,
    boxes: [
      { left: 0, right: 1440, top: 0, bottom: 93, color: yellow },
      { left: 0, right: 1440, top: 93, bottom: 900, color: yellow },
      { left: 0, right: 1440, top: 900, bottom: 1600, color: "rgb(31, 64, 216)" },
    ],
  };

  it("sees the same color above the hero's top edge as the hero, so that edge is invisible", () => {
    expect(colorAt(backdrop, 700, 93 - 1.5)).toBe(yellow);
  });

  it("sees a different color above the blue band, so its edge is real", () => {
    expect(colorAt(backdrop, 700, 900 - 1.5)).toBe(yellow);
    expect(colorAt(backdrop, 700, 900 - 1.5)).not.toBe("rgb(31, 64, 216)");
  });

  it("falls back to the page color where nothing is painted", () => {
    expect(colorAt(backdrop, 700, 1700)).toBe(paper);
  });
});

describe("home world", () => {
  it("describes kinds of things, not particular content", () => {
    for (const { select } of homeWorld.surfaces) {
      expect(select).not.toMatch(/data-object=|#|\.hero|\.band|\.join|\.map|\.wall/);
    }
  });
});

describe("greetings", () => {
  it("pairs every line with its heading", async () => {
    const { allGreetings, pickGreeting } = await import("./greetings");
    expect(allGreetings).toHaveLength(13);
    expect(allGreetings.filter((g) => g.heading === "Hey, neighbor!")).toHaveLength(5);
    expect(pickGreeting(() => 0)).toEqual({ heading: "Hey, stranger!", line: "We haven't met yet. The audacity." });
    expect(pickGreeting(() => 0.999)).toEqual({ heading: "Hey, neighbor!", line: "We've got some music to make and some people to meet." });
  });
});
