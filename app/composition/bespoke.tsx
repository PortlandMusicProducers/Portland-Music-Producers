import type { ComponentType } from "react";
import { GuildDoor } from "./GuildDoor";
import { ToneBars } from "./ToneBars";

/** Custom components that compositions can place by name. */
export const bespoke: Record<string, ComponentType> = {
  "tone-bars": ToneBars,
  "guild-door": GuildDoor,
};
