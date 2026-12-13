import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { DIVE_SITES } from "../dive/sites";
import { findsFor } from "../dive";
import { helpFor, liveryHelp, type HelpTopic } from "../help";
import { cardWords } from "../lineup/words";
import { layoutLineup } from "../lineup/layout";
import { PLACES_BY_SHIP } from "../places";
import { MARY_LIVERIES, specFor } from "../ships";
import { mary } from "../ships/mary";
import { poseidon } from "../ships/poseidon";
import { SIM_EVENT_KINDS } from "../sim/events";
import { simulate } from "../sim/run";
import type { SimTrack } from "../sim/track";
import type { WaveVariant } from "../sim/wave";
import {
  GIANT_WAVE_MOMENT_KINDS,
  MARY_REPORTED_LEAN_DEG,
  STORY_SURVIVED,
  captionContext,
  captionEventsBetween,
  captionFor,
  captionText,
  endWords,
  historyNote,
  isGiantWave,
  leanFromUpright,
  runInCaption,
  sinceText,
  storyOf,
  timelineMarks,
  waveMoments,
} from "../story";
import { GIANT_WAVE_CHOICES, isWaveOnly, waveChoicesFor } from "../whatIf";

/**
 * The Queen Mary's words (spec
 * docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md, R6,
 * R8, R10–R12): the giant wave of December 1942, which she survived.
 * Plain and exciting for a six-year-old; "troops", never "soldiers" (its
 * "die"); her lean always the run's own beside the reported 52°.
 */

/** Words for deaths, danger or blame, anywhere in a word ("sol-DIE-rs"). */
const GRIM = /die|dead|death|drown|kill|lost|scream|panic|trapped|blame/i;
/** Never claimed: a near capsize (her hull's lever still rises at 70°). */
const NEAR_CAPSIZE =
  /capsiz|more degrees|nearly (rolled|turned)|almost (rolled|turned)/i;

function peakOf(track: SimTrack): number {
  let most = 0;
  for (const f of track.frames)
    most = Math.max(most, leanFromUpright(f.listDeg));
  return Math.round(most);
}

const run = (v: WaveVariant) => simulate(mary, [], { wave: v });

describe("the Queen Mary's story words", () => {
  let real: SimTrack;
  let smaller: SimTrack;
  let ahead: SimTrack;
  beforeAll(() => {
    real = run("real");
    smaller = run("smaller");
    ahead = run("ahead");
  }, 60_000);

  it("is a story she survived, on a December afternoon", () => {
    expect(STORY_SURVIVED).toContain("mary");
    expect(isGiantWave(mary)).toBe(true);
    expect(isGiantWave(poseidon)).toBe(false);
    expect(storyOf(mary).period).toBe("afternoon");
    expect(sinceText(-20, mary)).toBe("Just before the giant wave");
    expect(sinceText(0, mary)).toBe("Just hit by the giant wave");
    expect(sinceText(120, mary)).toBe("2 min after the giant wave");
  });

  it("tells the war, the gale and the wave before it comes", () => {
    const say = (t: number, v: WaveVariant = "real") =>
      runInCaption(mary, 1, t, v)!;
    expect(say(-55)).toMatch(/December 1942/);
    expect(say(-55)).toMatch(/about 10,000 troops/);
    expect(say(-30)).toMatch(/winter gale/);
    expect(say(-10)).toMatch(/giant wave is coming at her right side/);
    expect(say(-10, "smaller")).not.toMatch(/giant/);
    expect(say(-10, "ahead")).toMatch(/bow/);
    // Another ship in her wave takes her place.
    expect(runInCaption(specFor("titanic", "mary"), 1, -55)).toMatch(
      /Titanic .*Queen Mary's place/
    );
  });

  it("walks her real run: the hit, her lean, back upright, on, made it", () => {
    const evs = captionEventsBetween(real, mary, -1, real.endT + 1);
    const kinds = evs.map((e) => e.kind);
    for (const k of [
      "collision",
      "leans-most",
      "rolls-back",
      "steams-on",
      "sheltered",
    ])
      expect(kinds).toContain(k);
    expect(kinds.indexOf("leans-most")).toBeLessThan(
      kinds.indexOf("rolls-back")
    );
    const lines = evs.map(
      (e) => captionFor(e, mary, captionContext(real, e.t, e)) ?? ""
    );
    const lean = lines.find((l) => /leans \d+°/.test(l))!;
    // The run's own number, to her left (port).
    expect(lean).toContain(`leans ${peakOf(real)}° over to her left`);
    expect(lines.join(" ")).toMatch(/She made it!/);
    for (const l of lines) {
      expect(l).not.toMatch(GRIM);
      expect(l).not.toMatch(NEAR_CAPSIZE);
    }
  });

  it("has a caption or an explicit none for every event and moment", () => {
    for (const k of [...SIM_EVENT_KINDS, ...GIANT_WAVE_MOMENT_KINDS]) {
      const text = captionText({ kind: k }, mary, { listDeg: -30 });
      if (text !== null) {
        expect(text.length).toBeGreaterThan(10);
        expect(text).not.toMatch(GRIM);
      }
    }
  });

  it("says only a little lean for the smaller wave, none to tell from ahead", () => {
    const m = (t: SimTrack) => waveMoments(t, mary).map((x) => x.kind);
    expect(m(smaller)).toContain("leans-most");
    expect(m(smaller)).not.toContain("rolls-back");
    expect(m(ahead)).not.toContain("leans-most");
  });

  it("marks the giant wave and her making it, never Whitefish Bay", () => {
    const marks = timelineMarks(real, mary);
    expect(marks.map((m) => m.kind)).toEqual(["wave", "shelter"]);
    expect(marks[0].label).toMatch(/^Giant wave, 2:30 PM$/);
    expect(marks[1].label).toMatch(/^She made it, /);
    expect(marks.map((m) => m.label).join(" ")).not.toMatch(/Whitefish/);
  });

  it("ends 'She made it!' with her lean beside the reported 52°, and Gourock", () => {
    const w = endWords(real, mary, 0, { wave: "real" });
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("She made it!");
    const text = w.lines.join(" ");
    expect(text).toContain(`${peakOf(real)}°`);
    expect(text).toContain(`${MARY_REPORTED_LEAN_DEG}°`);
    expect(text).toMatch(/Gourock, on the River Clyde in Scotland/);
    expect(text).not.toMatch(NEAR_CAPSIZE);
    expect(text).not.toMatch(GRIM);
    // Her What ifs say what that wave did.
    const small = endWords(smaller, mary, 0, { wave: "smaller" });
    expect(small.lines[0]).toMatch(/half as tall/);
    expect(small.lines[0]).toContain(`${peakOf(smaller)}°`);
    const fwd = endWords(ahead, mary, 0, { wave: "ahead" });
    expect(fwd.lines[0]).toMatch(/bow/);
  });

  it("shows her epilogue: she never sank, a hotel at Long Beach since 1967", () => {
    const note = historyNote(mary);
    expect(note).toMatch(/never sank/);
    expect(note).toMatch(/1967/);
    expect(note).toMatch(/Long Beach, California/);
    expect(note).toMatch(/sleep aboard/);
  });

  it("gives the parent line her game lean and the reported 52°, the Poseidon link, no 'soldiers'", () => {
    const line = PARENT_LINES.mary;
    expect(line).toContain(`she leans about ${peakOf(real)}`);
    expect(line).toMatch(/about 52 degrees/);
    expect(line).toMatch(/Poseidon Adventure/);
    expect(line).toMatch(/Long Beach/);
    expect(line).not.toMatch(/soldier/i);
  });

  it("words her wave choices for her, with nothing to smash", () => {
    expect(isWaveOnly(mary)).toBe(true);
    expect(isWaveOnly(specFor("titanic", "mary"))).toBe(true);
    expect(isWaveOnly(poseidon)).toBe(false);
    expect(waveChoicesFor(mary)).toBe(GIANT_WAVE_CHOICES);
    const help = Object.fromEntries(
      GIANT_WAVE_CHOICES.map((c) => [c.id, c.help])
    );
    expect(help.smaller).toBe("A wave half as tall: she only leans a little.");
    expect(help.ahead).toBe("From ahead: she climbs over it.");
    for (const c of GIANT_WAVE_CHOICES)
      expect(`${c.label} ${c.aria} ${c.help}`).not.toMatch(/left side/);
  });

  it("keeps every card of hers kind: help, paints, places, dive, line-up", () => {
    const texts: string[] = [];
    for (const topic of ["controls", "water", "bow", "lean", "power"])
      for (const v of ["real", "smaller", "ahead"] as const) {
        const h = helpFor(topic as HelpTopic, null, mary, v);
        texts.push(h.title, ...h.lines);
      }
    for (const l of MARY_LIVERIES) {
      const h = liveryHelp(mary, l.id);
      texts.push(...(h?.lines ?? []));
    }
    for (const p of PLACES_BY_SHIP.mary) texts.push(p.label, p.fact);
    for (const f of findsFor("mary")) texts.push(f.name, f.line, f.fact);
    texts.push(DIVE_SITES.mary!.intro, DIVE_SITES.mary!.place);
    const item = layoutLineup("lie").find((p) => p.item.id === "mary")!;
    texts.push(...cardWords(item.item, "lie").lines);
    for (const t of texts) {
      expect(t).not.toMatch(GRIM);
      expect(t).not.toMatch(/soldier/i);
    }
    expect(cardWords(item.item, "lie").lines[0]).toMatch(
      /never sank.*Long Beach/
    );
    expect(texts.join(" ")).toMatch(/Paul Gallico/);
  });
});

describe("another ship in the Queen Mary's wave", () => {
  it("is told her own lean, and that the real Queen Mary rolled back upright", () => {
    const titanic = specFor("titanic", "mary");
    const track = simulate(titanic, [], { wave: "real" });
    const w = endWords(track, titanic, 0, { wave: "real" });
    expect(w.outcome).toBe("floated");
    expect(w.lines.join(" ")).toContain(`${peakOf(track)}°`);
    expect(w.lines.join(" ")).toMatch(/real Queen Mary leaned far over too/);
    expect(historyNote(titanic)).toMatch(/Queen Mary's afternoon/);
    for (const e of captionEventsBetween(track, titanic, -1, track.endT + 1))
      expect(
        captionFor(e, titanic, captionContext(track, e.t, e)) ?? ""
      ).not.toMatch(GRIM);
  }, 30_000);

  it("says why a giant hardly leaned", () => {
    const icon = specFor("icon", "mary");
    const track = simulate(icon, [], { wave: "real" });
    const w = endWords(track, icon, 0, { wave: "real" });
    expect(w.title).toMatch(/rode out the giant wave/);
    expect(w.lines[0]).toMatch(/so big and heavy/);
  }, 30_000);
});

describe("the Queen Mary in another ship's story", () => {
  it("says the real Queen Mary never sank and is a hotel today", () => {
    const ship = specFor("mary", "titanic");
    const sank = {
      frames: [
        {
          t: 0,
          realT: 0,
          listDeg: 0,
          trimDeg: 0,
          groundedParts: [],
          bodies: [],
          water: [],
          waterAboardT: 0,
          power: 1,
        },
      ],
      events: [{ kind: "stern-under", t: 3600, realT: 3600 }],
      outcome: "sank",
      sankAtT: 3600,
      brokeAtT: null,
      breakX: null,
      endT: 3600,
    } as unknown as SimTrack;
    const w = endWords(sank, ship, 3);
    expect(w.lines.join(" ")).toMatch(
      /The real Queen Mary never sank: today she is a hotel at Long Beach/
    );
  });
});
