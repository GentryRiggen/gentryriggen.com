import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { specFor } from "../ships";
import { arizona } from "../ships/arizona";
import { simulate, whatIfOpenings } from "../sim/run";
import {
  BOMB_MOMENT_KINDS,
  BOMB_SETTLED_TITLE,
  MEMORIAL_AFTER_REST_S,
  MEMORIAL_T,
  bombMoments,
  captionText,
  endWords,
  historyNote,
  memorialRealT,
  sinceText,
  storyOf,
  timelineMarks,
} from "../story";

/**
 * The Arizona's words (spec R9, R12, R13): planes and bombs, never
 * people; her loss of life only in the parent line.
 */

/** Words for people, deaths or numbers of them (the 1.0 list). */
const UNKIND =
  /\b(die[ds]?|dying|dead|deaths?|kill\w*|drown\w*|scream\w*|people|passengers?|crew|sailors?|men|children|victims?|bodies|lives|lost|trapped|panic\w*|hurt|injured|enemy|Japan\w*|attack\w*)\b/i;

function kind(text: string | null) {
  if (text === null) return;
  expect(text).not.toMatch(UNKIND);
  expect(text).not.toMatch(/1,177/);
}

const real = simulate(arizona, arizona.realNight);
const miss = simulate(arizona, whatIfOpenings(arizona, []));

describe("the Arizona's story words", () => {
  it("names her cause and her morning", () => {
    const s = storyOf(arizona);
    expect(s.cause).toBe("the big bomb");
    expect(s.period).toBe("morning");
    expect(sinceText(600, arizona)).toMatch(/since the planes came/);
  });

  it("captions every event and moment kindly", () => {
    for (const e of real.events) kind(captionText(e, arizona));
    for (const m of bombMoments(real, arizona))
      kind(captionText({ kind: m.kind, index: m.index }, arizona));
    expect(captionText({ kind: "explosion", index: 0 }, arizona)).toMatch(
      /front mast/i
    );
  });

  it("has the planes, the near misses, the fires and today as moments", () => {
    const ms = bombMoments(real, arizona);
    const kinds = ms.map((m) => m.kind);
    for (const k of BOMB_MOMENT_KINDS) expect(kinds).toContain(k);
    expect(kinds.filter((k) => k === "planes-pass")).toHaveLength(
      arizona.bomb!.passes.length - 1
    );
    expect(kinds.filter((k) => k === "near-miss")).toHaveLength(
      arizona.bomb!.nearMisses.length
    );
    const ts = ms.map((m) => m.t);
    expect([...ts].sort((a, b) => a - b)).toEqual(ts);
    // No fires or memorial when the big bomb misses.
    const missKinds = bombMoments(miss, arizona).map((m) => m.kind);
    expect(missKinds).not.toContain("fires-burn");
    expect(missKinds).not.toContain("memorial");
  });

  it("comes to today two minutes after she rests, only in her own story", () => {
    const today = memorialRealT(real, arizona)!;
    const rest = real.events.find((e) => e.kind === "stern-lands")!.realT;
    expect(today).toBe(Math.max(MEMORIAL_T, rest + MEMORIAL_AFTER_REST_S));
    expect(memorialRealT(miss, arizona)).toBeNull();
    const titanicThere = specFor("titanic", "arizona");
    expect(memorialRealT(real, titanicThere)).toBeNull();
  });

  it("marks the big bomb and her resting on the bottom", () => {
    const marks = timelineMarks(real, arizona).map((m) => m.kind);
    expect(marks).toContain("bomb");
    expect(marks).toContain("sinks");
    for (const m of timelineMarks(real, arizona)) kind(m.label);
  });

  it("ends settled on the bottom, or afloat when the big bomb misses", () => {
    const r = endWords(real, arizona, 1);
    expect(r.title).toBe(BOMB_SETTLED_TITLE);
    [r.title, ...r.lines].forEach(kind);
    const m = endWords(miss, arizona, 0);
    expect(m.outcome).toBe("floated");
    expect(m.lines.join(" ")).toMatch(/missed/);
    [m.title, ...m.lines].forEach(kind);
  });

  it("keeps her loss of life to the parent line", () => {
    // What really happened (info, not play): calm, no loss of life.
    expect(historyNote(arizona)).not.toMatch(
      /\b(die[ds]?|dead|deaths?|kill\w*|lost|lives|bodies|1,177)\b/i
    );
    expect(historyNote(arizona)).toMatch(/memorial/i);
    expect(PARENT_LINES.arizona).toMatch(/1,177 sailors were lost/);
    expect(PARENT_LINES.arizona).not.toMatch(/walk/);
  });
});
