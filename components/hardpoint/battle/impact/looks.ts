import type { CardFaction } from "@/lib/hardpoint/battle/types";

/** How a shot crosses the board. */
export type ShotKind = "shell" | "burst" | "needle" | "rail" | "drones";

export interface ShotLook {
  kind: ShotKind;
  /** The neon: one bright colour, used only where there is fire. */
  color: string;
  /** The white-hot middle. */
  core: string;
}

/**
 * Each faction fires its own way: Brass lobs one heavy shell, the Rattlers
 * rattle off a burst, the Quiet draw a hairline you barely see, and
 * Overwatch burns a straight rail of light. The colours are each faction's
 * `--hp-neon` (Blacklight): keep them the same.
 */
export const SHOT_LOOK: Readonly<Record<CardFaction, ShotLook>> = {
  brass: { kind: "shell", color: "#e4ff1a", core: "#fff8d6" },
  rattlers: { kind: "burst", color: "#ff2e9f", core: "#ffe3d1" },
  quiet: { kind: "needle", color: "#9b5cff", core: "#e6fff6" },
  overwatch: { kind: "rail", color: "#12e2ff", core: "#e8f6ff" },
  neutral: { kind: "burst", color: "#dfe6f2", core: "#ffffff" },
};

/** A Drone Bay's swarm, in its side's colour. */
export function dronesOf(look: ShotLook): ShotLook {
  return { ...look, kind: "drones" };
}

/** How hard a hit lands: light, solid or crushing. */
export type Weight = 1 | 2 | 3;

export function weightOf(damage: number, chain = 0): Weight {
  const felt = damage + Math.max(0, chain - 1);
  if (felt >= 5) return 3;
  return felt >= 3 ? 2 : 1;
}

/** Whose fire it is, by its light (a Walker's gun is nobody's). */
export function shooterOf(look: ShotLook | undefined): CardFaction {
  const all = Object.entries(SHOT_LOOK) as [CardFaction, ShotLook][];
  return all.find(([, k]) => k.color === look?.color)?.[0] ?? "neutral";
}
