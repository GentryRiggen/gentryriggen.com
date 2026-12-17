import type { PilotBody } from "@/lib/hardpoint/costar/costars";

/**
 * Who you are (0.63.0), for the pictures and 3D that show you: set from the
 * save by Hardpoint.tsx before anything draws. Until you pick, you are him,
 * as you always were.
 */
let body: PilotBody = "him";

export function setPilotBody(next: PilotBody | null): void {
  body = next ?? "him";
}

export const pilotBody = (): PilotBody => body;
export const isHerPilot = (): boolean => body === "her";
/** The figure people.js builds for you. */
export const figureOfYou = (): "her" | "you" =>
  body === "her" ? "her" : "you";
