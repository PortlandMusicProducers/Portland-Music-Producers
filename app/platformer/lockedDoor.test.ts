import { describe, expect, it } from "vitest";
import { knockLevels } from "./knocks";
import { isSung, knockLines, LockedDoor, readingTime } from "./lockedDoor";

/** A repeatable random sequence. */
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

const levelOf = (text: string) => knockLevels.findIndex((level) => level.lines.includes(text));

describe("the locked door", () => {
  it("always says the same thing first", () => {
    for (const seed of [1, 2, 3]) expect(new LockedDoor(knockLevels, seeded(seed)).next().text).toBe("Nobody's given you the key. How rude.");
  });

  it("moves up a level at the set attempts, whatever is left unsaid", () => {
    const door = new LockedDoor(knockLevels, seeded(7));
    const levels = Array.from({ length: 12 }, () => levelOf(door.next().text));
    expect(levels).toEqual([0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
  });

  it("never repeats within a level, and says all of the last level before starting it again", () => {
    const door = new LockedDoor(knockLevels, seeded(11));
    const said = Array.from({ length: 8 }, () => door.next().text);
    expect(new Set(said.slice(1, 4)).size).toBe(3);
    expect(new Set(said.slice(4, 8)).size).toBe(4);
    const last = knockLevels.at(-1)!.lines;
    const cycles = Array.from({ length: last.length * 3 }, () => door.next().text);
    for (let i = 0; i < 3; i++) expect(new Set(cycles.slice(i * last.length, (i + 1) * last.length)).size).toBe(last.length);
  });

  it("never says the same thing twice in a row across reshuffles", () => {
    for (let seed = 1; seed < 60; seed++) {
      const door = new LockedDoor(knockLevels, seeded(seed));
      let before = "";
      for (let i = 0; i < 80; i++) {
        const { text } = door.next();
        expect(text).not.toBe(before);
        before = text;
      }
    }
  });

  it("starts over on every page load", () => {
    const first = new LockedDoor(knockLevels, seeded(3));
    first.next();
    first.next();
    const again = new LockedDoor(knockLevels, seeded(3));
    expect(again.count).toBe(0);
    expect(again.next().text).toBe("Nobody's given you the key. How rude.");
  });

  it("names each line by its place, keeps the writing as is, and gives long lines longer", () => {
    const { line, text } = new LockedDoor(knockLevels).next();
    expect(knockLines[line]).toBe(text);
    expect(knockLines).toContain("Whyyy?!?!?!?!!?!?!?!");
    expect(knockLines).toContain("Who me? Oh no officer. I would NEVE—GO GO GGO!");
    expect(isSung("♪ You can ring my bell-ell-ell ♪")).toBe(true);
    expect(isSung("Was that laughter?")).toBe(false);
    const macarena = knockLines.find((each) => each.includes("macarena"))!;
    expect(readingTime(macarena)).toBeGreaterThan(readingTime("Was that laughter?") + 5);
    expect(readingTime("Was that laughter?")).toBeGreaterThanOrEqual(3.5);
  });
});
