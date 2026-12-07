import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { helpFor, type HelpTopic } from "../help";
import { NORMANDIE_PLACE_IDS, PLACES_BY_SHIP } from "../places";
import { emptySave, parseSaveSalvaging, whatIfOf } from "../save";
import { specFor } from "../ships";
import { normandie } from "../ships/normandie";
import { SIM_EVENT_KINDS, type SimEvent } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  FIRE_MOMENT_KINDS,
  FIRE_ROLLED_TITLE,
  FIRE_UPRIGHT_TITLE,
  captionEventsBetween,
  captionText,
  endWords,
  fireMoments,
  historyNote,
  sinceText,
  storyOf,
  timelineMarks,
} from "../story";
import { resolveTime, timesOf } from "../times";
import {
  FIRE_WATER_CHOICES,
  SEA_COCKS_TOGGLE,
  fireChoiceText,
} from "../whatIf";

/** Words for people in danger, deaths or numbers of them (the 1.0 list). */
const UNKIND =
  /\b(die[ds]?|dying|dead|deaths?|kill\w*|drown\w*|scream\w*|people|passengers?|crew|children|victims?|bodies|lives|lost|trapped|panic\w*|hurt|injured)\b/i;
/** Never in her play words: sinking, blame, or a person's name. */
const NEVER =
  /\b(sank|sink|sinking|sunk|fault|blame\w*|careless\w*|Yourkevitch|Andrews|Navy's fault)\b/i;

function kind(text: string) {
  expect(text).not.toMatch(UNKIND);
  expect(text).not.toMatch(NEVER);
}

/** A frame of her night: shown time = real time. */
function frame(
  realT: number,
  p: { list?: number; water?: number; hose?: number } = {}
): SimFrame {
  return {
    t: realT,
    realT,
    bodies: [],
    water: [],
    waterAboardT: p.water ?? 0,
    trimDeg: 0,
    listDeg: p.list ?? 0,
    power: 1,
    groundedParts: [],
    hoseM3s: [p.hose ?? 0, 0],
  };
}

function track(
  frames: SimFrame[],
  outcome: SimTrack["outcome"],
  events: Pick<SimEvent, "kind" | "t" | "realT">[] = []
): SimTrack {
  return {
    frames,
    events: events as SimEvent[],
    outcome,
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: frames[frames.length - 1].t,
  };
}

const H = 3600;

/** Her real night in brief: hoses 0:20–5:30, a slow lean, over at 12:08. */
function realNight(): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= 13 * H; t += 300) {
    const hose = t >= 20 * 60 && t < 5.5 * H ? 0.31 : 0;
    const lean =
      t < 12 * H ? Math.min(40, t / 1000) : Math.min(79, 45 + t / 3000);
    // Water: the hoses' (about 1.1 t a second) and then the river's.
    const water = Math.min(t, 5.5 * H) * 0.32 + Math.max(0, t - 8 * H) * 0.5;
    frames.push(frame(t, { list: -lean, water, hose }));
  }
  return track(frames, "aground", [
    { kind: "collision", t: 0, realT: 0 },
    { kind: "aground", t: 12 * H + 480, realT: 12 * H + 480 },
  ]);
}

describe("the Normandie's words (the fire at Pier 88)", () => {
  it("counts from the fire, on her clock (2:30 PM)", () => {
    expect(sinceText(120, normandie)).toMatch(/since the fire started$/);
    expect(storyOf(normandie).realLabel).toBe("The real fire");
    expect(storyOf(normandie).cause).toBe("the fire");
  });

  it("has a kind caption, or none, for every event and fire moment", () => {
    for (const k of [...SIM_EVENT_KINDS, ...FIRE_MOMENT_KINDS])
      for (const fire of [
        undefined,
        { water: "real" as const, seaCocks: false },
        { water: "little" as const, seaCocks: true },
      ])
        for (const listDeg of [-10, 10]) {
          const text = captionText({ kind: k }, normandie, {
            ...(fire ? { fire } : {}),
            listDeg,
            restListDeg: 79,
          });
          if (text) kind(text);
        }
    expect(captionText({ kind: "collision" }, normandie)).toBe(
      "Sparks from a worker's tool set a pile of life jackets on fire. A fire starts on her top decks!"
    );
    expect(captionText({ kind: "aground" }, normandie)).toBe(
      "In the night, she rolls over onto her side in the mud!"
    );
  });

  it("finds the fire's moments from her frames, in the story's order", () => {
    const t = realNight();
    const moments = fireMoments(t, normandie);
    expect(moments.map((m) => m.kind).sort()).toEqual(
      [...FIRE_MOMENT_KINDS].sort()
    );
    // In time order, each before she rolls over (12:08 AM here).
    for (let k = 1; k < moments.length; k += 1)
      expect(moments[k].t).toBeGreaterThanOrEqual(moments[k - 1].t);
    for (const m of moments) expect(m.t).toBeLessThan(12 * H + 480);
    // None for another cause, and no moment once she has rolled over.
    expect(fireMoments(t, { cause: "collision" })).toEqual([]);
    const evs = captionEventsBetween(t, normandie, 0, 13 * H).map(
      (e) => e.kind
    );
    expect(evs).toContain("hoses-on");
    expect(evs).toContain("aground");
  });

  it("marks the timeline with her lights and her roll, not a sinking", () => {
    const t = realNight();
    t.events.push({ kind: "lights-out", t: 11 * H, realT: 11 * H } as SimEvent);
    const marks = timelineMarks(t, normandie);
    const labels = marks.map((m) => m.label);
    expect(labels.some((l) => l.startsWith("Rolls over"))).toBe(true);
    expect(labels.some((l) => l.startsWith("Lights out"))).toBe(true);
    for (const l of labels) kind(l);
  });

  it("ends her real night with the R10 title, at the time she rolled", () => {
    const end = endWords(realNight(), normandie, 0, { fireWater: "real" });
    expect(end.title).toBe(FIRE_ROLLED_TITLE);
    expect(end.title).toBe("She rolled over at the pier");
    expect(end.lines.join(" ")).toMatch(/2:38 AM/);
    for (const l of [end.title, ...end.lines]) kind(l);
  });

  it("ends a sea-cocks run upright on the river bottom, and a little water upright at the pier", () => {
    const frames = [0, H, 2 * H, 6 * H].map((t) =>
      frame(t, { list: -4, water: t * 2 })
    );
    const upright = endWords(track(frames, "aground"), normandie, 0, {
      seaCocks: true,
    });
    expect(upright.title).toBe(FIRE_UPRIGHT_TITLE);
    expect(upright.title).toBe("She sat down on the river bottom, upright");
    expect(upright.lines[0]).toMatch(/sea cocks open/);
    const floats = endWords(
      track(
        [0, H].map((t) => frame(t, { list: -2 })),
        "floated"
      ),
      normandie,
      0,
      { fireWater: "little" }
    );
    expect(floats.title).toBe("She stayed upright at the pier!");
    for (const l of [
      upright.title,
      ...upright.lines,
      floats.title,
      ...floats.lines,
    ])
      kind(l);
  });

  it("gives another ship in the fire her own ending, never 'sank'", () => {
    const host = specFor("titanic", "normandie");
    expect(host.cause).toBe("fire");
    const over = endWords(realNight(), host, 0);
    expect(over.title).toBe("The Titanic rolled over at the pier");
    expect(over.lines.join(" ")).toMatch(
      /The real Normandie rolled over at the pier/
    );
    for (const l of [over.title, ...over.lines]) kind(l);
    expect(historyNote(host)).not.toMatch(NEVER);
  });

  it("tells what really happened, and the grown-ups' line counts the hurt", () => {
    const note = historyNote(normandie);
    expect(note).toMatch(/by accident/);
    expect(note).toMatch(/2:45\sAM/);
    kind(note);
    expect(PARENT_LINES.normandie).toMatch(
      /one person died and about 285 were hurt/
    );
  });

  it("has What if words for the water and her sea cocks", () => {
    expect(FIRE_WATER_CHOICES.map((c) => c.label)).toEqual([
      "A little water",
      "The real amount",
      "A lot of water",
    ]);
    expect(SEA_COCKS_TOGGLE.label).toBe("Open her sea cocks");
    expect(SEA_COCKS_TOGGLE.help).toMatch(
      /set her down upright on the river bottom/
    );
    expect(fireChoiceText("lot", true)).toBe("A lot of water · sea cocks open");
    for (const c of FIRE_WATER_CHOICES) kind(`${c.label} ${c.aria} ${c.help}`);
    kind(`${SEA_COCKS_TOGGLE.aria(true)} ${SEA_COCKS_TOGGLE.aria(false)}`);
  });

  it("has help cards that say what happened and that she was grey that night", () => {
    const topics: HelpTopic[] = ["controls", "water", "bow", "lean", "power"];
    for (const t of topics) {
      const h = helpFor(t, null, normandie);
      for (const l of [h.title, ...h.lines]) kind(l);
    }
    const controls = helpFor("controls", null, normandie).lines.join(" ");
    expect(controls).toMatch(/fire started on the Normandie by accident/);
    expect(controls).toMatch(/painted navy grey/);
    expect(controls).toMatch(/Real is the night of the fire/);
    // Another ship in her place: no grey-paint line (that is hers).
    const titanicHelp = helpFor(
      "controls",
      null,
      specFor("titanic", "normandie")
    ).lines.join(" ");
    expect(titanicHelp).toMatch(/tied up in her place/);
    expect(titanicHelp).not.toMatch(/painted navy grey/);
  });

  it("plays at night, its real time named for the fire", () => {
    const times = timesOf("normandie");
    expect(times[0]).toMatchObject({
      id: "real",
      label: "Real: the night of the fire",
    });
    expect(times.map((t) => t.id)).not.toContain("night");
    expect(resolveTime("normandie", "night")).toBe("real");
  });

  it("has her X-ray places, the Grand Salon where the fire began among them", () => {
    expect(PLACES_BY_SHIP.normandie.map((p) => p.id)).toEqual([
      ...NORMANDIE_PLACE_IDS,
    ]);
    const salon = PLACES_BY_SHIP.normandie.find((p) => p.id === "grand-salon");
    expect(salon).toBeDefined();
    for (const p of PLACES_BY_SHIP.normandie)
      expect(`${p.label} ${p.fact}`).not.toMatch(NEVER);
  });
});

describe("her What if in the save", () => {
  const load = (whatIfByShip: unknown) =>
    parseSaveSalvaging({ ...emptySave(), whatIfByShip })!.save;

  it("keeps the water and the sea cocks", () => {
    const s = load({
      normandie: { ids: [], fireWater: "lot", seaCocks: true },
    });
    expect(whatIfOf(s, "normandie")).toEqual({
      ids: [],
      fireWater: "lot",
      seaCocks: true,
    });
  });

  it("loads an old What if without them, and drops an unknown water (no reset)", () => {
    expect(whatIfOf(load({ normandie: { ids: [] } }), "normandie")).toEqual({
      ids: [],
    });
    const odd = load({
      normandie: { ids: [], fireWater: "flood", seaCocks: "yes" },
      lusitania: { ids: ["br1"] },
    });
    expect(whatIfOf(odd, "normandie")).toEqual({ ids: [] });
    expect(whatIfOf(odd, "lusitania").ids).toEqual(["br1"]);
  });
});
