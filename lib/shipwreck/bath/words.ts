import type { ShipId } from "../ships/types";
import type { SimTrack } from "../sim/track";
import type { Trouble } from "./run";

/** Bath time's words: short, silly and easy to read aloud. */

export const TROUBLE_WORDS: Record<
  Trouble,
  { name: string; coming: string; hit: string }
> = {
  ice: {
    name: "Ice cube",
    coming: "Watch out! Ice cube!",
    hit: "SCRAAAPE!",
  },
  duck: {
    name: "Duck attack",
    coming: "Uh oh. Here comes the duck!",
    hit: "BONK!",
  },
  splash: {
    name: "Big splash",
    coming: "The duck is going to jump…",
    hit: "CANNONBALL!",
  },
  holes: {
    name: "Poke holes",
    coming: "Here comes the water!",
    hit: "Psssshhh!",
  },
};

export interface Beat {
  /** Seconds of play after the hit. */
  at: number;
  words: string;
  sound?: "snap" | "clunk" | "gulp" | "tip";
}

/** What is said as she goes down, from her own track. */
export function beatsOf(
  track: SimTrack,
  trouble: Trouble,
  playAt: (t: number) => number
): Beat[] {
  const beats: Beat[] = [{ at: 0, words: TROUBLE_WORDS[trouble].hit }];
  const add = (
    t: number | null | undefined,
    words: string,
    sound?: Beat["sound"]
  ) => {
    if (t === null || t === undefined) return;
    beats.push({ at: playAt(t), words, ...(sound ? { sound } : {}) });
  };
  const first = (test: (f: SimTrack["frames"][number]) => boolean) =>
    track.frames.find(test)?.t;
  if (track.outcome === "sank") {
    const lean = (f: SimTrack["frames"][number]) => {
      const roll = Math.abs(f.bodies[0].roll);
      return Math.min(roll, 2 * Math.PI - roll);
    };
    const over = first((f) => lean(f) > 2.4);
    const tip = first((f) => lean(f) > 0.3);
    const tilt = first((f) => Math.abs(f.bodies[0].pitch) > 0.12);
    if (over !== undefined) add(over, "Whoa! Upside down!", "tip");
    else add(tip, "She's tipping over!", "tip");
    if (tip === undefined || (tilt !== undefined && tilt < tip))
      add(
        tilt,
        (track.frames.find((f) => f.t === tilt)?.bodies[0].pitch ?? 0) > 0
          ? "Her front is going down!"
          : "Her back is going down!"
      );
    add(track.brokeAtT, "SNAP! She broke in two!", "snap");
    add(track.sankAtT, "Glug glug glug…", "gulp");
    add(track.endT, "Clunk! She's on the bottom.", "clunk");
  }
  beats.push({ at: beats[0].at + 2.6, words: "Glug… glug… she's filling up." });
  beats.sort((a, b) => a.at - b.at);
  // Two at once: the later one waits until the first can be read.
  const out: Beat[] = [];
  for (const b of beats) {
    const last = out[out.length - 1];
    out.push(last && b.at < last.at + 1.6 ? { ...b, at: last.at + 1.6 } : b);
  }
  return out;
}

/** The end card's title and line. */
export function endWords(
  ship: ShipId,
  name: string,
  trouble: Trouble,
  sank: boolean,
  holes: number
): { title: string; line: string } {
  if (!sank)
    return {
      title: "Still floating!",
      line:
        trouble === "holes"
          ? `${holes === 1 ? "One hole isn't" : `${holes} holes aren't`} enough. The walls inside her keep the rest dry. Poke some more!`
          : "She's a tough little ship.",
    };
  const title = "Glug! She sank!";
  switch (trouble) {
    case "ice":
      return {
        title,
        line:
          ship === "titanic"
            ? "The real Titanic went down just like this: front first, then snap!"
            : `That's how the real Titanic went down. This time it was ${name}!`,
      };
    case "duck":
      return {
        title,
        line:
          ship === "empress"
            ? "The real Empress of Ireland was hit in the side too, and she sank in 14 minutes."
            : "One bonk from a duck! Water in one side makes her lean, and then down she goes.",
      };
    case "splash":
      return {
        title,
        line:
          ship === "poseidon"
            ? "Upside down, just like in the Poseidon film!"
            : "One giant wave and she's upside down. Good jump, duck!",
      };
    default:
      return {
        title,
        line:
          holes === 1
            ? "It took just one hole! You found her weak spot."
            : `It took ${holes} holes. Can you sink her with fewer?`,
      };
  }
}
