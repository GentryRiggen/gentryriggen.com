import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { findsFor } from "../dive";
import { DIVE_SITES } from "../dive/sites";
import { helpFor, type HelpTopic } from "../help";
import { PLACES_BY_SHIP } from "../places";
import { parseSaveSalvaging } from "../save";
import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "../ships";
import { LEXINGTON_TIMES as T, lexington } from "../ships/lexington";
import { funLiveries, realLiveries } from "../ships/types";
import { SIM_EVENT_KINDS } from "../sim/events";
import { simulate, whatIfOpenings } from "../sim/run";
import {
  captionText,
  endWords,
  historyNote,
  runInCaption,
  storyOf,
  strikeMoments,
  timelineMarks,
} from "../story";
import { STRIKE_TOGGLES, strikeChoiceText } from "../whatIf";

/**
 * The USS Lexington's data and plumbing in the fast lane (spec
 * docs/superpowers/specs/2026-12-13-shipwreck-lexington-design.md; her
 * physics in sim/__tests__/lexington.test.ts, sims lane): her place in
 * the game, her words kept to planes, bombs and torpedoes (no people, no
 * "enemy", no nation named in the playful UI, R11), her What ifs' words
 * and save, her dive, and one cheap What-if run.
 */

/** Never in her playful words (R11). */
const GRIM =
  /die|dead|death|drown|kill|scream|panic|trapped|blame|enemy|japan|american|u\.s\.|sailor|pilot|crew|people|men\b/i;

describe("the Lexington in the game", () => {
  it("is a ship, with a wreck of her own and the airstrike's story", () => {
    expect(getShip("lexington")).toBe(lexington);
    expect(SHIP_IDS.slice(-7)).toEqual([
      "lexington",
      "felicity",
      "winterhaven",
      "tokio",
      "revenge",
      "arabia",
      "icecream",
    ]);
    expect(WRECK_IDS).toContain("lexington");
    expect(lexington.cause).toBe("airstrike");
    expect(lexington.name).toBe("Lexington");
  });

  it("has three real paints and at least five fun ones", () => {
    expect(realLiveries(lexington).map((l) => l.id)).toEqual([
      "navy-blue-1942",
      "measure-one-1941",
      "light-grey-1938",
    ]);
    expect(funLiveries(lexington).length).toBeGreaterThanOrEqual(5);
  });

  it("has places to visit and a dive with at least four finds", () => {
    expect(PLACES_BY_SHIP.lexington?.length ?? 0).toBeGreaterThan(0);
    expect(DIVE_SITES.lexington).toBeDefined();
    expect(findsFor("lexington").length).toBeGreaterThanOrEqual(4);
  });

  it("gives the parent line her history, the planes' nation said once", () => {
    const line = PARENT_LINES.lexington;
    expect(line).toMatch(/8 May 1942/);
    expect(line).toMatch(/Coral Sea/);
    expect(line.match(/Japanese/g)).toHaveLength(1);
  });
});

describe("her words (minimal; planes, bombs and torpedoes only)", () => {
  it("tells her day: the planes, then a long afternoon", () => {
    const s = storyOf(lexington);
    expect(s.cause).toBe("the planes");
    expect(s.period).toBe("day");
    expect(s.realLabel).toBe("The real day");
    expect(runInCaption(lexington, 1, -80)).toMatch(/Lady Lex/);
    expect(runInCaption(lexington, 1, -45)).toMatch(/Planes are coming/);
    expect(runInCaption(lexington, 1, -10)).toMatch(/Torpedo planes/);
  });

  it("captions every event and explosion with no grim words", () => {
    for (const kind of SIM_EVENT_KINDS)
      for (const index of [0, 1, 4, 5, 6, 8]) {
        const text = captionText({ kind, index }, lexington, { listDeg: -6 });
        if (text !== null) {
          expect(text.length).toBeGreaterThan(10);
          expect(text).not.toMatch(GRIM);
        }
      }
    expect(historyNote(lexington)).toMatch(/7:52/);
    expect(historyNote(lexington)).not.toMatch(GRIM);
  });

  it("helps with every topic in plain words", () => {
    const topics: HelpTopic[] = ["controls", "water", "bow", "lean", "power"];
    for (const topic of topics) {
      const h = helpFor(topic, null, lexington);
      expect(JSON.stringify(h)).not.toMatch(GRIM);
    }
  });

  it("words her three switches", () => {
    expect(STRIKE_TOGGLES.map((t) => t.id)).toEqual([
      "fuel",
      "torpedoes",
      "scuttle",
    ]);
    for (const t of STRIKE_TOGGLES)
      for (const w of [t.label(true), t.label(false), t.aria(true), t.help])
        expect(w).not.toMatch(GRIM);
    expect(strikeChoiceText(false, true, true)).toBe("The real day");
    expect(strikeChoiceText(true, true, true)).toBe("Fuel lines emptied");
    expect(strikeChoiceText(false, false, false)).toBe(
      "Only the bombs · not sunk that evening"
    );
  });

  it("tells another ship in her day the planes' story, not her own", () => {
    const titanic = specFor("titanic", "lexington");
    expect(titanic.cause).toBe("airstrike");
    expect(titanic.heel?.muster).toBeUndefined();
    expect(runInCaption(titanic, 1, -45)).toMatch(/Planes are coming/);
    expect(runInCaption(titanic, 1, -80)).toMatch(/in the Lexington's place/);
  });
});

describe("her moments and marks in a run (her fuel lines emptied)", () => {
  const tr = simulate(lexington, whatIfOpenings(lexington, []), {
    fuelPurged: true,
  });

  it("says the second torpedo, the bombs, her lean, the planes gone and level again, in order", () => {
    const ms = strikeMoments(tr, lexington);
    expect(ms.map((m) => m.kind)).toEqual([
      "strike-torpedo",
      "strike-near-miss",
      "strike-bomb",
      "strike-bomb",
      "strike-leans",
      "strike-planes-gone",
      "strike-level",
    ]);
    for (const m of ms) {
      const f = tr.frames.find((x) => x.t >= m.t);
      const text = captionText(m, lexington, { listDeg: f?.listDeg });
      expect(text).not.toBeNull();
      expect(text).not.toMatch(GRIM);
    }
    // Her lean is the run's own, said in whole degrees (history 6-7°).
    const lean = ms.find((m) => m.kind === "strike-leans")!;
    const f = tr.frames.find((x) => x.t >= lean.t)!;
    expect(captionText(lean, lexington, { listDeg: f.listDeg })).toMatch(
      /leans [67]° to the left/
    );
  });

  it("marks the planes and her return to the fleet", () => {
    expect(timelineMarks(tr, lexington).map((m) => m.label)).toEqual([
      expect.stringMatching(/^Planes attack/),
      expect.stringMatching(/^Stays afloat/),
      expect.stringMatching(/^Back with the fleet/),
    ]);
  });
});

describe("only the bombs", () => {
  const tr = simulate(lexington, whatIfOpenings(lexington, []), {
    aerialTorpedoes: false,
  });

  it("has no second torpedo and no lean to say, and the torpedoes miss", () => {
    const kinds = strikeMoments(tr, lexington).map((m) => m.kind);
    expect(kinds).not.toContain("strike-torpedo");
    expect(kinds).not.toContain("strike-leans");
    expect(
      captionText({ kind: "collision" }, lexington, { openings: [] })
    ).toMatch(/misses/);
    const w = endWords(tr, lexington, 0, { aerialTorpedoes: false });
    expect(w.lines[0]).toMatch(/With no torpedoes/);
  });
});

describe("her What ifs' save", () => {
  it("keeps her three switches, and drops anything that is not a boolean", () => {
    const parsed = parseSaveSalvaging({
      v: 3,
      whatIfByShip: {
        lexington: {
          ids: [],
          fuelPurged: true,
          aerialTorpedoes: false,
          scuttle: "no",
        },
      },
    });
    expect(parsed?.save.whatIfByShip?.lexington).toEqual({
      ids: [],
      fuelPurged: true,
      aerialTorpedoes: false,
    });
  });
});

describe("a What if in the fast lane: her fuel lines emptied", () => {
  const tr = simulate(lexington, whatIfOpenings(lexington, []), {
    fuelPurged: true,
  });

  it("lists her, stands her up, and brings her back to the fleet", () => {
    expect(tr.outcome).toBe("floated");
    const kinds = tr.events.map((e) => e.kind);
    expect(kinds).toContain("sheltered");
    expect(kinds).not.toContain("explosion");
    expect(kinds).not.toContain("boat-lowered");
    expect(tr.endT).toBeGreaterThanOrEqual(T.shelter - 1);
    expect(Math.min(...tr.frames.map((f) => f.listDeg))).toBeLessThan(-5);
    expect(Math.abs(tr.frames[tr.frames.length - 1].listDeg)).toBeLessThan(1.5);
  });

  it("ends with the fleet, and the real day after", () => {
    const w = endWords(tr, lexington, 0, { fuelPurged: true });
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("Back with the fleet!");
    expect(w.lines[0]).toMatch(/steamed on with the fleet/);
    expect(w.lines[1]).toMatch(/On the real day/);
    for (const l of w.lines) expect(l).not.toMatch(GRIM);
    expect(timelineMarks(tr, lexington).map((m) => m.kind)).toContain(
      "shelter"
    );
  });
});
