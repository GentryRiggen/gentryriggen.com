import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { DIVE_SITES } from "../dive/sites";
import { findsFor } from "../dive";
import { helpFor, liveryHelp, type HelpTopic } from "../help";
import { cardWords } from "../lineup/words";
import { layoutLineup } from "../lineup/layout";
import { PLACES_BY_SHIP } from "../places";
import { ramRun } from "../ram/ramSpec";
import { SHIP_IDS, WRECK_IDS, getShip, isSailingShip, specFor } from "../ships";
import { VASA_LIVERIES, VASA_TIMES, vasa } from "../ships/vasa";
import { SIM_EVENT_KINDS } from "../sim/events";
import { simulate, type SimOptions } from "../sim/run";
import type { SimTrack } from "../sim/track";
import {
  GUST_MOMENT_KINDS,
  VASA_RAISED,
  captionContext,
  captionEventsBetween,
  captionFor,
  captionText,
  endWords,
  gustMoments,
  historyNote,
  leanFromUpright,
  runInCaption,
  sinceText,
  storyOf,
  timelineMarks,
} from "../story";
import { gustChoiceText, gustTogglesFor } from "../whatIf";

/**
 * The Vasa's words (spec docs/superpowers/specs/2026-12-13-shipwreck-vasa-
 * design.md, R6, R7, R10–R12): Stockholm harbour, Sunday 10 August 1628.
 * Plain and exciting for a six-year-old; the people said once and gently
 * (most got away; about 30 did not); her leans and times the run's own.
 */

/** Words for deaths, danger or blame, anywhere in a word. */
const GRIM = /die|dead|death|drown|kill|lost|scream|panic|trapped|blame/i;
/** Her one gentle line about the people. */
const THIRTY = /about 30 did not/g;

function peakOf(track: SimTrack, from = -Infinity, to = Infinity): number {
  let most = 0;
  for (const f of track.frames)
    if (f.t >= from && f.t <= to)
      most = Math.max(most, leanFromUpright(f.listDeg));
  return Math.round(most);
}

const run = (o: SimOptions = {}) => simulate(vasa, [], o);
const linesOf = (track: SimTrack, ship = vasa) =>
  captionEventsBetween(track, ship, -1, track.endT + 1).map((e) =>
    // Without the clock ("3:45 PM — ").
    (captionFor(e, ship, captionContext(track, e.t, e)) ?? "").replace(
      /^[^—]* — /,
      ""
    )
  );

describe("the Vasa's story words", () => {
  let real: SimTrack;
  let shut: SimTrack;
  let ballast: SimTrack;
  let calm: SimTrack;
  beforeAll(() => {
    real = run();
    shut = run({ portholesOpen: false });
    ballast = run({ ballast: true });
    calm = run({ gusts: false });
  }, 60_000);

  it("counts her afternoon from the first gust", () => {
    expect(storyOf(vasa).period).toBe("afternoon");
    expect(sinceText(10, vasa)).toBe("Sailing out in a light breeze");
    expect(sinceText(VASA_TIMES.gust1 + 5, vasa)).toBe(
      "A gust fills her sails"
    );
    expect(sinceText(VASA_TIMES.gust1 + 125, vasa)).toBe(
      "2 min after the first gust"
    );
  });

  it("tells the salute, her four sails of ten and her open gunports first", () => {
    const say = (t: number) => runInCaption(vasa, 1, t)!;
    expect(say(-55)).toMatch(/BOOM! .* salute/);
    expect(say(-55)).toMatch(/Sunday 10 August 1628/);
    expect(say(-30)).toMatch(/Tre Kronor/);
    expect(say(-30)).toMatch(/Four of her ten sails/);
    expect(say(-5)).toMatch(/gunports are open/);
    // Another ship in her afternoon sets no sails.
    const titanic = specFor("titanic", "vasa");
    expect(runInCaption(titanic, 1, -55)).toMatch(/Titanic .*Vasa's place/);
    expect(runInCaption(titanic, 1, -5)).not.toMatch(/sails|gunports/);
  });

  it("walks her real afternoon: two gusts, back up, the sea in, over, down", () => {
    const evs = captionEventsBetween(real, vasa, -1, real.endT + 1);
    const kinds = evs.map((e) => e.kind);
    for (const k of [
      "collision",
      "gust",
      "gust-leans",
      "gust-back",
      "sea-in",
      "goes-over",
      "stern-under",
      "mast-tops",
    ])
      expect(kinds).toContain(k);
    expect(kinds.filter((k) => k === "gust")).toHaveLength(2);
    // The first gust leans her and she comes back; the second floods her.
    const order = (
      [
        "gust-leans",
        "gust-back",
        "sea-in",
        "goes-over",
        "stern-under",
        "mast-tops",
      ] as const
    ).map((k) => kinds.indexOf(k));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const lines = linesOf(real);
    const g1 = peakOf(real, VASA_TIMES.gust1, VASA_TIMES.gust2);
    expect(g1).toBeGreaterThanOrEqual(5);
    // The run's own number, to her left (port).
    expect(lines).toContain(`The gust leans her ${g1}° over to her left!`);
    expect(lines).toContain("She comes back up. Phew!");
    expect(lines).toContain("Here comes another gust, stronger this time!");
    expect(lines.join(" ")).toMatch(/pours in through her open gunports/);
    expect(lines.join(" ")).toMatch(/hold on to them until a boat comes/);
    for (const l of lines) expect(l).not.toMatch(GRIM);
  });

  it("has a caption or an explicit none for every event and moment", () => {
    for (const k of [...SIM_EVENT_KINDS, ...GUST_MOMENT_KINDS]) {
      const text = captionText({ kind: k }, vasa, { listDeg: -10 });
      if (text !== null) {
        expect(text.length).toBeGreaterThan(10);
        expect(text).not.toMatch(GRIM);
      }
    }
  });

  it("tells only the gusts that blew, and no sea coming in when it didn't", () => {
    const m = (t: SimTrack) => gustMoments(t, vasa).map((x) => x.kind);
    expect(m(calm)).toEqual([]);
    expect(m(shut)).not.toContain("sea-in");
    expect(m(shut)).not.toContain("mast-tops");
    // Shut, the second gust leans her far, and she comes back.
    const leans = gustMoments(shut, vasa).filter(
      (x) => x.kind === "gust-leans"
    );
    expect(leans.map((x) => x.index)).toContain(1);
    expect(m(shut)).toContain("gust-back");
    expect(m(ballast)).not.toContain("sea-in");
  });

  it("marks each gust, the sea through her gunports, and her end", () => {
    const marks = timelineMarks(real, vasa);
    expect(marks.map((x) => x.kind)).toEqual([
      "gust",
      "gust",
      "ports",
      "sinks",
    ]);
    expect(marks[0].label).toBe("First gust, 3:45 PM");
    expect(marks[1].label).toBe("Second gust, 3:46 PM");
    expect(marks[2].label).toMatch(/^Sea through the gunports, 3:46 PM$/);
    expect(marks[3].label).toMatch(/^Sinks, 3:4\d PM$/);
    const safe = timelineMarks(shut, vasa);
    expect(safe.map((x) => x.kind)).toEqual(["gust", "gust", "shelter"]);
    expect(safe[2].label).toMatch(/^On her way to Älvsnabben, /);
    expect(timelineMarks(calm, vasa).map((x) => x.kind)).toEqual(["shelter"]);
  });

  it("ends her real afternoon with the run's numbers, the people once, and 1961", () => {
    const w = endWords(real, vasa, 0, {});
    expect(w.outcome).toBe("sank");
    expect(w.title).toMatch(/^Vasa sank at 3:4\d PM$/);
    const text = w.lines.join(" ");
    const g1 = peakOf(real, VASA_TIMES.gust1, VASA_TIMES.gust2);
    expect(text).toContain(`The first gust leaned her ${g1}°`);
    // 2 min 33 s after the second gust (sim README): about 2½ minutes.
    expect(text).toContain("she sank about 2½ minutes later");
    expect(w.lines).toContain(VASA_RAISED);
    expect(text).toMatch(/Anders Franzén found her in 1956/);
    expect(text).toMatch(/On 24 April 1961/);
    expect(w.lines).toHaveLength(2);
    // The people said once, on the card and its history note together.
    const all = `${text} ${historyNote(vasa)}`;
    expect(all.match(THIRTY)).toHaveLength(1);
    expect(all).not.toMatch(/died|dead|drown/i);
  });

  it("says honestly what each What if did, with the run's own lean", () => {
    const s = endWords(shut, vasa, 0, { portholesOpen: false });
    expect(s.outcome).toBe("floated");
    expect(s.title).toBe("She sailed on!");
    expect(s.lines[0]).toBe(
      `With her gunports shut, the gusts leaned her as far as ${peakOf(shut)}°, but no water could get in, and she sailed on out of the harbour, on her way to Älvsnabben.`
    );
    expect(peakOf(shut)).toBeGreaterThanOrEqual(15);
    const b = endWords(ballast, vasa, 0, { ballast: true });
    expect(b.lines[0]).toBe(
      `With more ballast in her hold, the gusts leaned her only ${peakOf(ballast)}°, and she sailed on out of the harbour, on her way to Älvsnabben.`
    );
    expect(b.lines[1]).toMatch(/all the ballast there was room for/);
    const c = endWords(calm, vasa, 0, { gusts: false });
    expect(c.lines[0]).toBe(
      `With no gusts, the light breeze leaned her only ${peakOf(calm)}°, and she sailed on out of the harbour, on her way to Älvsnabben.`
    );
    for (const w of [s, b, c])
      expect(w.lines.join(" ")).toMatch(/In real life the second gust/);
  });

  it("words her three switches, and only the gusts for a ship in her place", () => {
    expect(gustTogglesFor(vasa).map((t) => t.id)).toEqual([
      "gunports",
      "ballast",
      "gusts",
    ]);
    const labels = gustTogglesFor(vasa).flatMap((t) => [
      t.label(true),
      t.label(false),
    ]);
    expect(labels).toEqual([
      "Gunports open",
      "Gunports shut",
      "Ballast as it was",
      "More ballast",
      "Gusts",
      "No gusts",
    ]);
    expect(gustTogglesFor(specFor("titanic", "vasa")).map((t) => t.id)).toEqual(
      ["gusts"]
    );
    expect(gustChoiceText(false, false, true)).toBe("Gunports shut");
    expect(gustChoiceText(true, false, true)).toBe("The real afternoon");
  });

  it("gives the parent line the test's lesson and the museum", () => {
    const line = PARENT_LINES.vasa;
    expect(line).toMatch(/too tall and too light down low/);
    expect(line).toMatch(/30 men/);
    expect(line).toMatch(/lesson in listening to your tests/);
    expect(line).toMatch(/Vasa Museum/);
    expect(line.match(THIRTY)).toHaveLength(1);
  });

  it("keeps every card of hers kind, and tells her fact cards", () => {
    const texts: string[] = [];
    for (const topic of ["controls", "water", "bow", "lean", "power"]) {
      const h = helpFor(topic as HelpTopic, null, vasa);
      texts.push(h.title, ...h.lines);
    }
    for (const l of VASA_LIVERIES) {
      const h = liveryHelp(vasa, l.id);
      texts.push(...(h?.lines ?? []));
    }
    for (const p of PLACES_BY_SHIP.vasa) texts.push(p.label, p.fact);
    for (const f of findsFor("vasa")) texts.push(f.name, f.line, f.fact);
    texts.push(DIVE_SITES.vasa!.intro, DIVE_SITES.vasa!.place);
    const item = layoutLineup("lie").find((p) => p.item.id === "vasa")!;
    texts.push(...cardWords(item.item, "lie").lines);
    for (const t of texts) expect(t).not.toMatch(GRIM);
    const all = texts.join(" ");
    // R10's fact cards.
    expect(all).toMatch(/sank before she had even left the harbour/);
    expect(all).toMatch(/30 men ran back and forth/);
    expect(all).toMatch(/She had ten sails\. Only four/);
    expect(all).toMatch(/64 cannons/);
    expect(all).toMatch(/about 500 carved sculptures/);
    expect(all).toMatch(/No shipworms/);
    expect(all).toMatch(/raised in 1961/);
    expect(cardWords(item.item, "lie").lines[0]).toMatch(
      /The oldest ship in the game: she sank in 1628, 284 years before the Titanic/
    );
  });
});

describe("another ship in the Vasa's afternoon", () => {
  it("is told her own small lean (no sails up) and that the Vasa sank", () => {
    const titanic = specFor("titanic", "vasa");
    const track = simulate(titanic, [], {});
    const w = endWords(track, titanic, 0, {});
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("The Titanic steamed on!");
    expect(w.lines[0]).toBe(
      `With no sails up for the wind to push, the gusts leaned her only ${peakOf(track)}°, and she went on out of the harbour.`
    );
    expect(w.lines[1]).toMatch(/The real Vasa sank in a few minutes/);
    expect(historyNote(titanic)).toMatch(/Vasa's afternoon/);
    for (const l of linesOf(track, titanic)) {
      expect(l).not.toMatch(GRIM);
      expect(l).not.toMatch(/gunports/);
    }
  }, 30_000);
});

describe("the Vasa in another ship's story", () => {
  it("says the real Vasa never left Stockholm harbour", () => {
    const ship = specFor("vasa", "titanic");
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
      /The real Vasa never sailed out of Stockholm harbour: she sank there in 1628/
    );
  });

  it("sails, never steams, as ram mode's rammer or its target", () => {
    expect(runInCaption(ramRun("titanic", "vasa").target, 1, -25)).toBe(
      "The Vasa sails straight at the Titanic's right side."
    );
    expect(runInCaption(ramRun("vasa", "fitzgerald").target, 1, -25)).toBe(
      "The Fitzgerald steams straight at the Vasa's right side."
    );
  });

  it("has no engines in a crash: the Hawke's bump or the rocks", () => {
    const afloat = (endT: number) =>
      ({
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
        events: [],
        outcome: "floated",
        sankAtT: null,
        brokeAtT: null,
        breakX: null,
        endT,
      }) as unknown as SimTrack;
    const ENGINES = /engine|steam/i;
    const hawke = specFor("vasa", "olympic");
    const hawkeEnd = endWords(afloat(3600), hawke, 0).lines.join(" ");
    expect(hawkeEnd).not.toMatch(ENGINES);
    const rocks = specFor("vasa", "concordia");
    const dark = captionText({ kind: "lights-out" }, rocks, {});
    expect(dark).toMatch(/lanterns go out/);
    expect(dark).not.toMatch(ENGINES);
    const rocksEnd = endWords(afloat(3600), rocks, 0).lines.join(" ");
    expect(rocksEnd).not.toMatch(ENGINES);
    // A steamship in the same stories keeps her engines.
    expect(
      captionText({ kind: "lights-out" }, specFor("titanic", "concordia"), {})
    ).toMatch(/engines and rudder stop/);
  });

  it("sails in the calm stories too: the convoy, the whistle, the ice", () => {
    const ENGINES = /engine|steam(?!s away)|whistle/i;
    const words = (kind: string, wreck: string, index?: number) =>
      captionText(
        { kind, index } as Parameters<typeof captionText>[0],
        specFor("vasa", wreck as Parameters<typeof specFor>[1]),
        {}
      ) ?? "";
    // The Carpathia's convoy: no steam of her own, the convoy steams off.
    expect(words("steam-start", "carpathia")).toBe("");
    expect(words("steam-stop", "carpathia")).toMatch(/convoy steams away/);
    expect(words("steam-stop", "carpathia")).not.toMatch(ENGINES);
    // The Britannic's 9 AM signal: her sails in and her bell.
    expect(words("radio", "britannic", 0)).toMatch(/sails/);
    expect(words("radio", "britannic", 0)).not.toMatch(ENGINES);
    // The Endurance's lead: sails up, not full steam.
    const lead = { ...specFor("vasa", "endurance"), iceLetsGo: true as const };
    for (const kind of ["lead-steam", "lead-sails"] as const) {
      const w = captionText({ kind }, lead, {}) ?? "";
      expect(w).toMatch(/sails/i);
      expect(w).not.toMatch(ENGINES);
    }
    // Every other story's captions: no engines, steam, whistles or
    // funnels of her own (the convoy may steam away; planes have
    // propellers).
    const OWN = /engine|steam(?!s away)|whistle|funnel/i;
    for (const wreck of WRECK_IDS) {
      if (wreck === "vasa") continue;
      const spec = specFor("vasa", wreck);
      for (const kind of SIM_EVENT_KINDS)
        for (const index of [undefined, 0, 1])
          expect(captionText({ kind, index }, spec, {}) ?? "").not.toMatch(OWN);
    }
    // A steamship keeps her steam.
    expect(
      captionText(
        { kind: "lead-sails" },
        { ...specFor("titanic", "endurance"), iceLetsGo: true as const },
        {}
      )
    ).toMatch(/Full steam ahead/);
  });

  it("sails, never steams, in the Queen Mary's gale", () => {
    const ship = specFor("vasa", "mary");
    expect(captionText({ kind: "steams-on" }, ship, {})).toMatch(
      /She sails on through the gale/
    );
  });
});

describe("a sailing ship, from her data", () => {
  it("is a ship with no funnels (the Vasa, the Queen Anne's Revenge), in her own story or another's", () => {
    const sailing = SHIP_IDS.filter((id) => isSailingShip(getShip(id)));
    expect(sailing).toEqual(["vasa", "revenge"]);
    for (const wreck of WRECK_IDS)
      expect(isSailingShip(specFor("vasa", wreck))).toBe(true);
  });
});
