/**
 * How a Walker goes (0.66.0, the Reset; painted since 0.72.0): in two
 * parts, with weight and no jokes. It is doomed (it staggers, kneels or
 * sags), then its core goes (a white flash, a pillar of light, or the
 * light pulled in). Three of each, so it doesn't repeat.
 */

export type Doom = "stagger" | "kneel" | "sag";
export type Core = "flash" | "pillar" | "implode";
export type DoomId = `${Doom}-${Core}`;

export const DOOMS: readonly Doom[] = ["stagger", "kneel", "sag"];
export const CORES: readonly Core[] = ["flash", "pillar", "implode"];
