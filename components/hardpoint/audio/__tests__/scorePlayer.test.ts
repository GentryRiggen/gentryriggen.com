import type { VoiceEngine } from "@/components/game-audio/primitives";
import {
  createFakeAudio,
  type FakeContext,
  type FakeNode,
} from "@/components/game-audio/testing/fakeAudio";
import {
  battleBar,
  fanfarePhrase,
  menuBar,
  overdrivePhrase,
  type ScoreNote,
} from "../score";
import { cueScore } from "../scoreCues";
import { createDesk, playNote, startScore, UNDER_VOICE } from "../scorePlayer";
import { playSound } from "../sound";

const fake = createFakeAudio();

/** The fake context, with the nodes the desk needs that it leaves out. */
function engineOf(): { engine: VoiceEngine; ctx: FakeContext } {
  fake.install();
  const ctx = new window.AudioContext() as unknown as FakeContext;
  const extra = ctx as unknown as Record<string, unknown>;
  const node = () => {
    const made = ctx.createGain() as FakeNode & {
      delayTime?: unknown;
      addEventListener?: unknown;
    };
    made.delayTime = made.gain;
    return made;
  };
  const param = () => ({ ...ctx.createGain().gain });
  const comp = ctx.createDynamicsCompressor;
  extra.createDynamicsCompressor = () =>
    Object.assign(comp(), {
      threshold: param(),
      ratio: param(),
      attack: param(),
      release: param(),
      knee: param(),
    });
  extra.createConvolver = node;
  extra.createDelay = node;
  extra.createWaveShaper = node;
  const osc = ctx.createOscillator;
  extra.createOscillator = () =>
    Object.assign(osc(), { addEventListener: jest.fn() });
  const source = ctx.createBufferSource;
  extra.createBufferSource = () =>
    Object.assign(source(), {
      addEventListener: jest.fn(),
      playbackRate: param(),
    });
  const buffer = ctx.createBuffer();
  const engine = {
    ctx,
    bus: ctx.createGain(),
    white: buffer,
    brown: buffer,
  } as unknown as VoiceEngine;
  return { engine, ctx };
}

beforeEach(() => fake.reset());
afterEach(() => fake.uninstall());

describe("the desk", () => {
  it("plays every instrument, and pans by a plain gain where it can't", () => {
    const { engine } = engineOf();
    const desk = createDesk(engine);
    const notes = [
      ...battleBar(7, "desperate", { key: "brass", own: "quiet", edge: "you" }),
      ...battleBar(0, "desperate", { key: "rattlers", own: "overwatch" }),
      ...menuBar(0, "brass"),
      ...overdrivePhrase("quiet", "brass", { root: 0, third: 3 }),
      ...fanfarePhrase("brass", true),
    ];
    for (const note of notes) playNote(desk, note, 1, 0.19);
    expect(desk.ringing.length).toBeGreaterThan(10);
    expect(fake.sources.length).toBeGreaterThan(notes.length);
  });

  it("pumps under the kick smoothly, never with a step", () => {
    const { engine } = engineOf();
    const desk = createDesk(engine);
    const before = fake.nodes.length;
    const kick: ScoreNote = {
      instrument: "kick",
      at: 0,
      length: 2,
      freq: 0,
      level: 1,
    };
    playNote(desk, kick, 3, 0.19);
    const desks = fake.nodes.slice(0, before);
    const glides = desks.filter((n) =>
      n.gain.setTargetAtTime.mock.calls.some(([v, t]) => v === 0.45 && t >= 3)
    );
    expect(glides).toHaveLength(1);
    expect(
      desks.some((n) =>
        n.gain.setValueAtTime.mock.calls.some(([v]) => v === 0.45)
      )
    ).toBe(false);
  });

  it("lets go of what is ringing, and only that", () => {
    const { engine } = engineOf();
    const desk = createDesk(engine);
    for (const note of menuBar(0, "brass")) playNote(desk, note, 1, 0.2);
    desk.release(2, 0.3);
    for (const note of desk.ringing) {
      expect(note.release.gain.linearRampToValueAtTime).toHaveBeenCalledWith(
        0,
        2.3
      );
      expect(note.end).toBeLessThanOrEqual(2.3);
    }
  });

  it("makes room for a voice: quieter, and its band carved out", () => {
    const { engine } = engineOf();
    const desk = createDesk(engine);
    const before = fake.nodes.length;
    desk.dip(true, 5);
    const touched = fake.nodes
      .slice(0, before)
      .flatMap((n) => n.gain.setTargetAtTime.mock.calls);
    expect(touched).toContainEqual([UNDER_VOICE, 5, expect.any(Number)]);
    expect(touched).toContainEqual([-7, 5, expect.any(Number)]);
  });
});

describe("startScore", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("plays, answers cues (sound effects on or off), and stops", () => {
    const { engine, ctx } = engineOf();
    const stop = startScore(
      () => engine,
      () => ({ mood: "burning", faction: "brass", own: "quiet" })
    );
    ctx.currentTime = 0.5;
    jest.advanceTimersByTime(500);
    const before = fake.sources.length;
    expect(before).toBeGreaterThan(0);
    playSound("wreck", { weight: 3 });
    cueScore({ kind: "overdrive", faction: "quiet" });
    expect(fake.sources.length).toBeGreaterThan(before + 2);
    stop();
    const after = fake.sources.length;
    cueScore({ kind: "overdrive", faction: "quiet" });
    jest.advanceTimersByTime(500);
    expect(fake.sources.length).toBe(after);
  });

  it("starts over from the top of the phrase after the page was away", () => {
    const { engine, ctx } = engineOf();
    let isAway = false;
    const stop = startScore(
      () => (isAway ? null : engine),
      () => ({ mood: "battle", faction: "brass", own: "brass" })
    );
    ctx.currentTime = 1;
    jest.advanceTimersByTime(1000);
    isAway = true;
    jest.advanceTimersByTime(5000);
    isAway = false;
    ctx.currentTime = 1.2;
    jest.advanceTimersByTime(100);
    // Back in from silence, rather than carrying on mid-phrase.
    const faded = fake.nodes.filter((n) =>
      n.gain.setTargetAtTime.mock.calls.some(
        ([value, time]) => value === 0.0001 && time === 1.2
      )
    );
    expect(faded.length).toBeGreaterThan(0);
    stop();
  });
});
