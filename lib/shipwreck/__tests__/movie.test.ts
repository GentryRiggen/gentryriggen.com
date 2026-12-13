import {
  CHAPTER_GAP_S,
  MAX_CHAPTERS,
  chapterText,
  movieChapters,
  ROLL_WORDS,
} from "../movie";
import { rollOver } from "../playback";
import { WRECK_IDS, getShip } from "../ships";
import { fitzgerald } from "../ships/fitzgerald";
import { lusitania } from "../ships/lusitania";
import { doria } from "../ships/doria";
import { elizabeth } from "../ships/elizabeth";
import { titanic } from "../ships/titanic";
import { SIM_EVENT_KINDS, type SimEvent } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";

/** Never on a card: anyone hurt, or numbers of people. */
const UNKIND =
  /\b(die[ds]?|dying|dead|deaths?|kill\w*|drown\w*|scream\w*|victims?|bodies|lives|lost|trapped|panic\w*|hurt)\b/i;

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}

const ev = (kind: SimEvent["kind"], t: number, index?: number): SimEvent =>
  index === undefined ? { kind, t, realT: t } : { kind, t, realT: t, index };

function track(
  events: SimEvent[],
  endT: number,
  extra: Partial<SimTrack> = {}
): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= endT; t += 10) frames.push(frame(t));
  return {
    frames,
    events,
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT,
    ...extra,
  };
}

/** A Titanic-shaped night, much shorter. */
const NIGHT = track(
  [
    ev("collision", 0),
    ev("rocket", 600, 0),
    ev("boat-lowered", 1200, 3),
    ev("boat-lowered", 1300, 0),
    ev("rocket", 1400, 1),
    ev("lights-out", 2000),
    ev("breakup", 3000),
    ev("stern-under", 3100),
    ev("bow-lands", 3200),
    ev("stern-lands", 3260),
  ],
  3300,
  { sankAtT: 3100, brokeAtT: 3000 }
);

const words = (cs: { words: string }[]) => cs.map((c) => c.words);

describe("movieChapters", () => {
  it("gives none without a track", () => {
    expect(movieChapters(null, titanic)).toEqual([]);
  });

  it("names the night's turning points in time order, with the clock", () => {
    const cs = movieChapters(NIGHT, titanic, { openings: titanic.realNight });
    expect(words(cs)).toEqual([
      "Iceberg!",
      "Rockets in the sky",
      "Lifeboats away",
      "Lights out",
      "She breaks in two",
      "Down she goes",
      "On the sea floor",
    ]);
    expect(chapterText(cs[0])).toBe("11:40 PM \u2014 Iceberg!");
    // The first boat down (whatever its number), only once.
    expect(cs[2].t).toBe(1200);
    for (let i = 1; i < cs.length; i += 1)
      expect(cs[i].t).toBeGreaterThan(cs[i - 1].t);
  });

  it("keeps the more important of two close cards", () => {
    const t = track(
      [
        ev("collision", 0),
        ev("lights-out", 500),
        ev("breakup", 510),
        ev("boat-lowered", 900, 0),
        ev("rocket", 905, 0),
      ],
      1000
    );
    const cs = movieChapters(t, titanic);
    // The break beats the lights; on a tie, the earlier one stays.
    expect(words(cs)).toEqual([
      "Iceberg!",
      "She breaks in two",
      "Lifeboats away",
    ]);
    for (let i = 1; i < cs.length; i += 1)
      expect(cs[i].t - cs[i - 1].t).toBeGreaterThanOrEqual(CHAPTER_GAP_S);
  });

  it("never says the same words twice (her bow and stern landing)", () => {
    const cs = movieChapters(NIGHT, titanic);
    expect(words(cs).filter((w) => w === "On the sea floor")).toHaveLength(1);
  });

  it(`caps the cards at ${MAX_CHAPTERS}`, () => {
    const kinds: SimEvent["kind"][] = [
      "rocket",
      "boat-lowered",
      "last-boat",
      "lights-out",
      "funnel-falls",
      "breakup",
      "bow-under",
      "stern-under",
      "bow-lands",
      "floating-steady",
    ];
    const t = track(
      [ev("collision", 0), ...kinds.map((k, i) => ev(k, 200 * (i + 1), 0))],
      2400
    );
    const cs = movieChapters(t, titanic);
    expect(cs.length).toBe(MAX_CHAPTERS);
    expect(cs[0].words).toBe("Iceberg!");
  });

  it("says only what her story says (no rockets or boats in the storm)", () => {
    const t = track(
      [
        ev("collision", 0),
        ev("rocket", 300, 0),
        ev("boat-lowered", 600, 0),
        ev("hatch-fails", 900, 1),
        ev("bow-under", 1200),
        ev("stern-under", 1260),
      ],
      1400
    );
    const cs = words(movieChapters(t, fitzgerald));
    expect(cs[0]).toBe("The big storm");
    expect(cs).not.toContain("Rockets in the sky");
    expect(cs).not.toContain("Lifeboats away");
    expect(cs).toContain("Waves over the deck");
    expect(cs).toContain("She dives!");
  });

  it("the Lusitania: a torpedo, and no rockets", () => {
    const t = track(
      [ev("collision", 0), ev("rocket", 200, 0), ev("lights-out", 400)],
      600
    );
    const cs = words(movieChapters(t, lusitania, { hits: 1 }));
    expect(cs).toEqual(["Torpedo!", "Lights out"]);
  });

  it("the Queen Mary makes it; the Poseidon stands up", () => {
    const t = track([ev("collision", 0), ev("sheltered", 200)], 300, {
      outcome: "floated",
    });
    expect(words(movieChapters(t, getShip("mary")))).toContain("She made it!");
    expect(words(movieChapters(t, getShip("poseidon")))).toContain(
      "She stands up!"
    );
  });

  it("the Queen Mary's wave: her lean, her roll back, the gale on", () => {
    // 41° over at 10 s, upright by 40 s (her real night, shorter).
    const lean: Record<number, number> = { 10: -41, 20: -30, 30: -15 };
    const t = track([ev("collision", 0), ev("sheltered", 300)], 300, {
      outcome: "floated",
    });
    for (const f of t.frames) f.listDeg = lean[f.t] ?? 0;
    const cs = words(
      movieChapters(t, getShip("mary"), {
        wave: {
          variant: "real",
          smashed: false,
        },
      })
    );
    expect(cs).toContain("She rolls back up!");
    expect(cs).toContain("The worst is over");
    expect(cs).toContain("She made it!");
    expect(cs.length).toBeGreaterThanOrEqual(3);
  });

  it.each(WRECK_IDS.map((id) => [id]))(
    "%s: short, kind words, the first card at the hit",
    (id) => {
      const spec = getShip(id);
      // Every kind of event, a minute apart.
      const t = track(
        SIM_EVENT_KINDS.map((k, i) => ev(k, i * 60, 0)),
        SIM_EVENT_KINDS.length * 60
      );
      const cs = movieChapters(t, spec, { openings: spec.realNight });
      expect(cs.length).toBeGreaterThanOrEqual(1);
      expect(cs[0].t).toBe(0);
      expect(cs.length).toBeLessThanOrEqual(MAX_CHAPTERS);
      for (const c of cs) {
        const n = c.words.trim().split(/\s+/).length;
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(5);
        expect(c.words).not.toMatch(UNKIND);
        expect(c.clock).toMatch(/\d:\d\d (AM|PM)/);
      }
    }
  );
});

describe("her roll onto her side gets its card in its slow motion (1.53)", () => {
  /** Her lean ramps from `t0` at `degPerS`, to 150°. */
  function rolling(
    events: SimEvent[],
    endT: number,
    t0: number,
    degPerS: number,
    extra: Partial<SimTrack> = {}
  ): SimTrack {
    const tr = track(events, endT, extra);
    for (const f of tr.frames)
      f.listDeg = f.t < t0 ? 5 : Math.min(150, 5 + (f.t - t0) * degPerS);
    return tr;
  }

  it('the Andrea Doria: "She rolls over!" as she goes, not the lean\'s earlier card', () => {
    const tr = rolling(
      [
        ev("collision", 0),
        ev("bow-under", 3700),
        ev("stern-under", 3800),
        ev("stern-lands", 3850),
      ],
      3900,
      2000,
      0.5,
      { sankAtT: 3800 }
    );
    const r = rollOver(tr)!;
    const cs = movieChapters(tr, doria, { openings: doria.realNight });
    const card = cs.find((c) => c.words === ROLL_WORDS)!;
    expect(card.t).toBe(r.t);
    expect(card.t).toBeGreaterThanOrEqual(r.from);
    expect(card.t).toBeLessThanOrEqual(r.to);
    expect(words(cs)).not.toContain("Over on her side");
    expect(words(cs).filter((w) => w === ROLL_WORDS)).toHaveLength(1);
  });

  it("the Queen Elizabeth: her card moves into her slow lean", () => {
    const tr = rolling(
      [ev("collision", 0), ev("aground", 2600), ev("floating-steady", 3500)],
      3500,
      2000,
      0.05,
      { outcome: "aground" }
    );
    const r = rollOver(tr)!;
    const cs = movieChapters(tr, elizabeth, {});
    const rolls = cs.filter((c) => c.words === ROLL_WORDS);
    expect(rolls).toHaveLength(1);
    expect(rolls[0].t).toBe(r.t);
  });
});
