import { isAppearance, randomAppearance, type Appearance } from "../platformer/appearance";

/**
 * Who a visitor says they are: a display name they chose, and how their character looks.
 * Nothing here is verified. It is a name tag, not an account. A signed-in member profile can
 * later supply the same shape, with `verified` set, without changing anything that uses it.
 */
export type Identity = {
  /** Random, made on this device. Tells this visitor's own characters apart from other people's. */
  id: string;
  /** What to call them. Empty until they introduce themselves. */
  name: string;
  appearance: Appearance;
  verified: false;
};

/** Longest display name, in characters. */
export const nameLength = 24;

const key = "pmp:visitor:v1";
/** Where the previous version kept a look for one visit, picked up so it isn't lost. */
const oldKey = "pmp:appearance:v2";

type Store = Pick<Storage, "getItem" | "setItem">;

/**
 * Tidies a name someone typed or sent: no control or direction-changing characters, single spaces,
 * and no longer than `nameLength`. Returns "" when nothing is left.
 */
export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const text = raw
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .trim();
  return Array.from(text).slice(0, nameLength).join("").trim();
}

/** This visitor, as remembered on this device, or a new one with a random look and no name yet. */
export function loadIdentity(store: Store | undefined = localStore(), old: Store | undefined = sessionStore()): Identity {
  try {
    const saved = JSON.parse(store?.getItem(key) ?? "null") as Partial<Identity> | null;
    if (saved && typeof saved.id === "string" && /^[\w-]{8,40}$/.test(saved.id) && isAppearance(saved.appearance)) {
      return { id: saved.id, name: cleanName(saved.name), appearance: saved.appearance, verified: false };
    }
  } catch {
    // Unreadable: start again.
  }
  let appearance = randomAppearance();
  try {
    const earlier: unknown = JSON.parse(old?.getItem(oldKey) ?? "null");
    if (isAppearance(earlier)) appearance = earlier;
  } catch {
    // Nothing to carry over.
  }
  return { id: newId(), name: "", appearance, verified: false };
}

/** Remembers the visitor on this device. Quietly does nothing where storage is switched off. */
export function saveIdentity(identity: Identity, store: Store | undefined = localStore()) {
  try {
    store?.setItem(key, JSON.stringify({ id: identity.id, name: identity.name, appearance: identity.appearance }));
  } catch {
    // Full or switched off: the name lasts for this page only.
  }
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 8)).join("-");
}

function localStore(): Store | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function sessionStore(): Store | undefined {
  try {
    return typeof sessionStorage === "undefined" ? undefined : sessionStorage;
  } catch {
    return undefined;
  }
}
