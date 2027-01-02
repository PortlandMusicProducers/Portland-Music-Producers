import { describe, expect, it } from "vitest";
import { randomAppearance } from "../platformer/appearance";
import { cleanName, loadIdentity, nameLength, saveIdentity } from "../visitors/identity";
import { RateLimit, readInfo, readState, roundState, sameState, type SharedState } from "./protocol";

const state: SharedState = { k: "0.2.1", u: 0.5, v: 0.25, pu: 0.1, pv: 0.2, vx: 3, vy: 0, f: 1, g: true, mood: "awake", rest: null, play: true, wave: 0, arrive: 1, knock: 0, how: null, line: -1, fret: 0 };

function memory() {
  const store = new Map<string, string>();
  return { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) };
}

describe("names", () => {
  it("tidies what people type", () => {
    expect(cleanName("  Sam   the\tproducer ")).toBe("Sam the producer");
    expect(cleanName("Ev\u202Eil\u0000")).toBe("Evil");
    expect(cleanName("   ")).toBe("");
    expect(cleanName(42)).toBe("");
    expect(Array.from(cleanName("x".repeat(100)))).toHaveLength(nameLength);
  });
});

describe("identity", () => {
  it("is remembered on this device, name and look", () => {
    const store = memory();
    const first = loadIdentity(store, undefined);
    expect(first.name).toBe("");
    saveIdentity({ ...first, name: "Camila" }, store);
    const again = loadIdentity(store, undefined);
    expect(again).toEqual({ ...first, name: "Camila" });
  });

  it("starts again if what was saved is damaged", () => {
    const store = { getItem: () => '{"id":"x","appearance":"plaid"}', setItem: () => {} };
    const identity = loadIdentity(store, undefined);
    expect(identity.id).not.toBe("x");
    expect(identity.appearance.headphones).toBeTruthy();
  });
});

describe("protocol", () => {
  it("accepts valid visitor info and tidies the name", () => {
    const look = randomAppearance();
    expect(readInfo({ id: "abcdefgh-1234", name: "  Jo  ", look })).toEqual({ id: "abcdefgh-1234", name: "Jo", look });
  });

  it("rejects visitor info without a name, id or real look", () => {
    const look = randomAppearance();
    expect(readInfo({ id: "abcdefgh", name: "   ", look })).toBeNull();
    expect(readInfo({ id: "<script>", name: "Jo", look })).toBeNull();
    expect(readInfo({ id: "abcdefgh", name: "Jo", look: { ...look, shirt: "plaid" } })).toBeNull();
    expect(readInfo(null)).toBeNull();
  });

  it("accepts a valid state, clamping wild numbers", () => {
    expect(readState(state)).toEqual(state);
    const wild = readState({ ...state, vx: 1e9, u: -1e9 })!;
    expect(wild.vx).toBe(60);
    expect(wild.u).toBe(-4);
  });

  it("rejects malformed states", () => {
    expect(readState({ ...state, k: "body > div" })).toBeNull();
    expect(readState({ ...state, u: "0.5" })).toBeNull();
    expect(readState({ ...state, v: Number.NaN })).toBeNull();
    expect(readState("hello")).toBeNull();
  });

  it("falls back to safe values for unknown moods and flags", () => {
    const odd = readState({ ...state, mood: "flying", rest: "hover", f: 7, g: "yes" })!;
    expect(odd).toMatchObject({ mood: "awake", rest: null, f: 1, g: false });
  });

  it("only passes door lines by their place in the list, never free text", () => {
    expect(readState({ ...state, knock: 3, how: "shove", line: 0 })).toMatchObject({ knock: 3, how: "shove", line: 0 });
    expect(readState({ ...state, knock: 4, how: "kick", line: "OPEN UP" })).toMatchObject({ knock: 4, how: null, line: -1 });
    expect(readState({ ...state, line: 1e6 })!.line).toBe(-1);
    expect(readState({ ...state, line: 1.5 })!.line).toBe(-1);
    expect(readState({ ...state, fret: 7 })!.fret).toBe(1);
    expect(readState({ ...state, fret: "very" })!.fret).toBe(0);
  });

  it("treats tiny wobbles as no change", () => {
    const a = roundState(state);
    const b = roundState({ ...state, u: state.u + 0.00001 });
    expect(sameState(a, b)).toBe(true);
    expect(sameState(a, roundState({ ...state, u: state.u + 0.01 }))).toBe(false);
  });

  it("limits how often each sender is heard", () => {
    const limit = new RateLimit(10, 5);
    const allowed = Array.from({ length: 20 }, () => limit.allow("a", 0)).filter(Boolean).length;
    expect(allowed).toBe(5);
    expect(limit.allow("b", 0)).toBe(true);
    expect(limit.allow("a", 1000)).toBe(true);
  });
});
