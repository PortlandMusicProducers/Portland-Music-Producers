import { knockLevels } from "./knocks";

/** Ways of trying a locked door. */
export const tries = ["knock", "handle", "shove"] as const;
export type Try = (typeof tries)[number];

type Levels = readonly { from: number; lines: readonly string[] }[];

/** Every line, in order, so a line can be named by its position. */
export const knockLines: readonly string[] = knockLevels.flatMap((level) => level.lines);

export const isSung = (line: string) => line.includes("♪");

/** Seconds to leave a line up: long enough to read, longer ones longer. */
export const readingTime = (line: string) => Math.min(15, Math.max(3.5, 2.5 + line.length / 17));

export type Attempt = { count: number; line: number; text: string };

/**
 * Counts one visitor's attempts at the door and picks what their character says each time (see
 * `knocks.ts`). Kept only for this page load: reloading starts the sequence over.
 */
export class LockedDoor {
  private tries = 0;
  private bags: number[][] = [];
  private last = -1;
  private starts: number[];
  private lines: readonly string[];

  constructor(
    private levels: Levels = knockLevels,
    private random: () => number = Math.random,
  ) {
    this.lines = levels.flatMap((level) => level.lines);
    let start = 0;
    this.starts = levels.map((level) => (start += level.lines.length) - level.lines.length);
  }

  get count() {
    return this.tries;
  }

  /** How fed up a character would be by now: a little after the first try, at the end of its tether by about the thirteenth. */
  get fret() {
    return this.tries === 0 ? 0 : Math.min(1, 0.15 + this.tries * 0.065);
  }

  next(): Attempt {
    const count = ++this.tries;
    const level = this.levelAt(count);
    const own = this.levels[level]!.lines.map((_, i) => this.starts[level]! + i);
    let bag = this.bags[level] ?? [];
    if (bag.length === 0) {
      bag = shuffle(own, this.random);
      // A fresh shuffle never starts with the line just said.
      if (bag.length > 1 && bag.at(-1) === this.last) [bag[0], bag[bag.length - 1]] = [bag.at(-1)!, bag[0]!];
    }
    const line = bag.pop()!;
    this.bags[level] = bag;
    this.last = line;
    return { count, line, text: this.lines[line]! };
  }

  private levelAt(count: number) {
    let level = 0;
    this.levels.forEach((each, i) => {
      if (count >= each.from) level = i;
    });
    return level;
  }
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
