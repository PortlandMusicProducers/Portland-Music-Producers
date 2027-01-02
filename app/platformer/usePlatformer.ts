import { useEffect } from "react";
import type { JoinRoom } from "../multiplayer/room";
import type { WorldSpec } from "./types";

/**
 * Adds the platformer to a page once the page is ready. The engine is its own download,
 * fetched when the browser is idle, so it never counts against the page's first load. With
 * Supabase configured (see docs/platformer.md), visitors see one another; without it, or if it
 * can't be reached, each sees only their own character.
 */
export function usePlatformer(world: WorldSpec) {
  useEffect(() => {
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
    const start = () =>
      void Promise.all([import("./mountPlatformer"), url && key ? import("../multiplayer/supabase") : null])
        .then(([{ mountPlatformer }, multiplayer]) => {
          let joinRoom: JoinRoom | undefined;
          if (multiplayer && url && key) joinRoom = multiplayer.supabaseRooms({ url, key });
          if (!cancelled) destroy = mountPlatformer(world, { joinRoom });
        })
        .catch(() => {
          // The page works the same without its characters.
        });
    const idle = "requestIdleCallback" in window;
    const handle = idle ? requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 800);
    return () => {
      cancelled = true;
      if (idle) cancelIdleCallback(handle);
      else clearTimeout(handle);
      destroy?.();
    };
  }, [world]);
}
