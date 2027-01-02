import type { SharedState, VisitorInfo } from "./protocol";

/**
 * A shared space that visitors are in together: the homepage now, and later the guildhall or a
 * personal studio. How it is carried (Supabase Realtime today) stays behind this interface, so
 * characters and pages never depend on it.
 */
export type Room = {
  /** Shares where this visitor's character is. Call as often as you like: it is throttled, and unchanged states aren't sent. */
  send(state: SharedState): void;
  /** Shares a change of name or look. */
  update(info: VisitorInfo): void;
  leave(): void;
};

/** What a room reports. Keys tell apart each open tab, so one visitor with two tabs shows twice. */
export type RoomEvents = {
  join(key: string, info: VisitorInfo): void;
  leave(key: string): void;
  state(key: string, state: SharedState): void;
};

export type JoinRoom = (name: string, self: VisitorInfo, events: RoomEvents) => Room;
