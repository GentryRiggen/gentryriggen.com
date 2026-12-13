import { NO_WRECK_IDS, SHIP_IDS, specFor } from "../ships";
import { poseidon } from "../ships/poseidon";
import type { WreckId } from "../ships/types";
import type { SimTrack } from "../sim/track";
import { timelineMarks } from "../story";

/**
 * The timeline's end mark when she makes it (`sheltered`, 1.52.1): a ship
 * that rides it out with no shelter of her own (the Poseidon) once read
 * "Whitefish Bay", the Edmund Fitzgerald's shelter. Each mark names only
 * her own story's place, or what she did.
 */

function shelteredTrack(listDeg: number): SimTrack {
  return {
    frames: [
      { t: 0, realT: 0, listDeg },
      { t: 300, realT: 300, listDeg: 2 },
    ],
    events: [{ kind: "sheltered", t: 300, realT: 300 }],
    outcome: "floated",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 300,
  } as unknown as SimTrack;
}

function shelterLabel(
  track: SimTrack,
  ship: Parameters<typeof timelineMarks>[1]
): string | undefined {
  return timelineMarks(track, ship).find((m) => m.kind === "shelter")?.label;
}

describe("the end mark when she makes it", () => {
  it("says the Poseidon stood up again after leaning far over", () => {
    const label = shelterLabel(shelteredTrack(60), poseidon);
    expect(label).toMatch(/^Stands up again, /);
  });

  it("says the Poseidon rode over a wave that hardly leaned her", () => {
    const label = shelterLabel(shelteredTrack(5), poseidon);
    expect(label).toMatch(/^Rides over the wave, /);
  });

  it("never borrows another story's place, for any ship in any story", () => {
    const wrecks = SHIP_IDS.filter(
      (id) => !(NO_WRECK_IDS as readonly string[]).includes(id)
    ) as WreckId[];
    const seen: string[] = [];
    for (const ship of SHIP_IDS)
      for (const wreck of [null, ...wrecks]) {
        let spec;
        try {
          spec = specFor(ship, wreck);
        } catch {
          continue;
        }
        const label = shelterLabel(shelteredTrack(5), spec);
        if (!label) continue;
        seen.push(label);
        const place = label.replace(/, [^,]*$/, "");
        // A place name only ever comes from her own story's shelter.
        if (/Whitefish|Cowes|Mobile|Galveston|South Georgia/.test(place))
          expect(spec.shelter?.name).toBe(place);
      }
    expect(seen.length).toBeGreaterThan(0);
  });
});
