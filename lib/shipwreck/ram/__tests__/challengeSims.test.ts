import { simulate } from "../../sim/run";
import {
  CHALLENGES,
  type ChallengeId,
  type ChallengeSetup,
  challengeChoice,
  challengeResultOf,
  judge,
  startSetupOf,
} from "../challenges";
import { ramRun } from "../ramSpec";

/**
 * Every ship crash challenge (1.56) with the real physics: a setup that
 * wins all three stars, and the aim screen's start (her middle room,
 * square on, on her right side, moving, at the challenge's start speed and
 * sea), which wins none. A sims-lane test (jest.sims.js): about two dozen
 * runs, a few minutes, the Icon's and the Doria's the slowest.
 *
 * A physics change that moves one shows here: find a new winning aim
 * (or change the challenge) and update its words in `challenges.ts`.
 */

const THREE: Record<ChallengeId, ChallengeSetup> = {
  // The Lusitania's bow into the Fitz's engine room: she floats on.
  "fitz-float": aim("engine", 90, "full"),
  // Slow from ahead into the Lusitania's boiler room 3: on the floor.
  "lusitania-slow": aim("br3", 110, "slow"),
  // Full into the Stockholm's fore peak: 1,400 t in her bow, afloat.
  "stockholm-float": aim("fore-peak", 90, "full"),
  // From ahead into the Wonder's room 9, her stopped: on the floor.
  "wonder-sink": aim("wtc9", 120, "full", { stopped: true }),
  // Half speed from ahead into the Carpathia's boiler room: she breaks.
  "carpathia-break": aim("boiler", 110, "half"),
  // Into the Arizona's after magazines in the fog: she rolls and sinks
  // in about 16 minutes.
  "arizona-sink": aim("mag3", 90, "full", { sea: "empress" }),
  // From ahead into the Empress's deep tank: under in about 16 minutes.
  "empress-fast": aim("deep-tank", 110, "full", { sea: "empress" }),
  // Full into the Icon's aftmost room: about 1,000 t, afloat.
  "icon-float": aim("wtc1", 90, "full"),
  // A little from behind into the moving Heritage's middle: keel up.
  "heritage-roll": aim("crew3", 70, "full"),
  // Slow from behind into the Concordia's room 8: still filling.
  "concordia-filling": aim("wtc8", 30, "slow"),
  // Half from behind into the Doria's engine room in the fog.
  "doria-filling": aim("engine", 45, "half", { sea: "empress" }),
  // Half into the Titanic's aft shaft tunnel in the fog.
  "titanic-filling": aim("tunnel-2", 90, "half", { sea: "empress" }),
};

function aim(
  hitCompartmentId: string,
  angleDeg: number,
  speed: ChallengeSetup["speed"],
  more: Partial<ChallengeSetup> = {}
): ChallengeSetup {
  return {
    hitCompartmentId,
    angleDeg,
    speed,
    side: "starboard",
    stopped: false,
    sea: "olympic",
    ...more,
  };
}

function play(id: ChallengeId, setup: ChallengeSetup) {
  const c = CHALLENGES.find((x) => x.id === id)!;
  const { target } = ramRun(c.target, c.rammer, challengeChoice(c, setup));
  const track = simulate(target, target.realNight, { portholesOpen: true });
  const result = challengeResultOf(track);
  return { stars: judge(c, setup, result), result };
}

jest.setTimeout(900_000);

describe.each(CHALLENGES.map((c) => [c.id, c] as const))(
  "the %s challenge",
  (id, c) => {
    it("is won with three stars", () => {
      const { stars, result } = play(id, THREE[id]);
      expect({ stars, result }).toMatchObject({ stars: 3 });
      expect(result).toBeDefined();
    });

    it("is lost from the aim screen's start", () => {
      const { stars } = play(id, startSetupOf(c));
      expect(stars).toBe(0);
    });
  }
);
