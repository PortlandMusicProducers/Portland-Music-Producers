import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { RateLimit, readInfo, readState, roundState, sameState, type SharedState, type VisitorInfo } from "./protocol";
import type { JoinRoom, Room, RoomEvents } from "./room";

export type SupabaseConfig = { url: string; key: string };

/** Fastest a character's state is sent, and how often it is sent anyway, for anyone who missed one. */
const interval = 100;
const keyframe = 15_000;
/** How long a hidden tab stays in the room before stepping out. */
const hiddenGrace = 30_000;

/**
 * Rooms carried by Supabase Realtime: Presence says who is here and who they are, Broadcast
 * carries where their characters are. The channel is public (no sign-in, nothing stored), so
 * everything received is checked, and each sender is rate limited. If Supabase can't be reached,
 * the room stays empty and nothing else is affected.
 */
export function supabaseRooms(config: SupabaseConfig): JoinRoom {
  return (name, self, events) => join(config, name, self, events);
}

function join(config: SupabaseConfig, name: string, self: VisitorInfo, events: RoomEvents): Room {
  // One key per open tab.
  const key = `${self.id}:${Math.random().toString(36).slice(2, 8)}`;
  let info = self;
  let client: SupabaseClient | null = null;
  let channel: RealtimeChannel | null = null;
  let subscribed = false;
  let tracked = false;
  let closed = false;
  let latest: SharedState | null = null;
  let sent: SharedState | null = null;
  let sentAt = 0;
  let flushTimer = 0;
  let hiddenTimer = 0;
  const peers = new Map<string, VisitorInfo>();
  const limit = new RateLimit(20, 30);

  function flush() {
    flushTimer = 0;
    if (!channel || !subscribed || !tracked || !latest || document.hidden) return;
    const now = performance.now();
    if (sameState(sent, latest)) return;
    if (now - sentAt < interval) {
      flushTimer = window.setTimeout(flush, interval - (now - sentAt));
      return;
    }
    sent = latest;
    sentAt = now;
    void channel.send({ type: "broadcast", event: "state", payload: { ...latest, from: key } });
  }

  function schedule() {
    if (!flushTimer) flushTimer = window.setTimeout(flush, Math.max(0, interval - (performance.now() - sentAt)));
  }

  /** Sends the current state again at the next chance, for someone who just arrived. */
  function resend() {
    sent = null;
    schedule();
  }

  function track() {
    if (!channel || !subscribed || document.hidden) return;
    tracked = true;
    void channel.track({ ...info, v: 1 });
    resend();
  }

  function sync() {
    if (!channel) return;
    const state = channel.presenceState();
    const here = new Set<string>();
    let arrived = false;
    for (const [peer, metas] of Object.entries(state)) {
      if (peer === key) continue;
      const found = readInfo((metas as unknown[])[0]);
      if (!found) continue;
      here.add(peer);
      const known = peers.get(peer);
      if (!known || known.name !== found.name || JSON.stringify(known.look) !== JSON.stringify(found.look)) {
        peers.set(peer, found);
        events.join(peer, found);
        arrived ||= !known;
      }
    }
    for (const peer of peers.keys()) {
      if (here.has(peer)) continue;
      peers.delete(peer);
      limit.forget(peer);
      events.leave(peer);
    }
    if (arrived) resend();
  }

  function clearPeers() {
    for (const peer of peers.keys()) events.leave(peer);
    peers.clear();
  }

  function onVisibility() {
    clearTimeout(hiddenTimer);
    if (document.hidden) {
      // A short look at another tab keeps the character here; a long one steps out until they're back.
      hiddenTimer = window.setTimeout(() => {
        if (channel && tracked) void channel.untrack();
        tracked = false;
      }, hiddenGrace);
    } else if (!tracked) track();
    else resend();
  }

  function onPageHide() {
    if (channel && tracked) void channel.untrack();
  }

  void import("@supabase/supabase-js")
    .then(({ createClient }) => {
      if (closed) return;
      client = createClient(config.url, config.key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        realtime: { params: { eventsPerSecond: 20 } },
      });
      channel = client.channel(`space:${name}`, {
        config: { private: false, broadcast: { self: false, ack: false }, presence: { key } },
      });
      channel
        .on("presence", { event: "sync" }, sync)
        .on("broadcast", { event: "state" }, ({ payload }) => {
          const from = (payload as { from?: unknown } | undefined)?.from;
          if (typeof from !== "string" || !peers.has(from) || !limit.allow(from, performance.now())) return;
          const state = readState(payload);
          if (state) events.state(from, state);
        })
        .subscribe((status) => {
          subscribed = status === "SUBSCRIBED";
          if (subscribed) track();
          else {
            tracked = false;
            if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") clearPeers();
          }
        });
    })
    .catch(() => {
      // Offline or blocked: carry on alone.
    });

  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("pagehide", onPageHide);
  // Now and then, the current state again, in case anyone missed it.
  const heartbeat = window.setInterval(resend, keyframe);

  return {
    send(state) {
      latest = roundState(state);
      if (!sameState(sent, latest)) schedule();
    },
    update(next) {
      info = next;
      if (tracked && channel) void channel.track({ ...info, v: 1 });
    },
    leave() {
      closed = true;
      clearTimeout(flushTimer);
      clearTimeout(hiddenTimer);
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pagehide", onPageHide);
      clearPeers();
      if (channel) {
        if (tracked) void channel.untrack();
        void client?.removeChannel(channel);
      }
      void client?.realtime.disconnect();
    },
  };
}
