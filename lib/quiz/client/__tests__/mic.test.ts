import { MAX_CLIP_MS } from "../../api";
import {
  CLOSED,
  FINISH_MS,
  OPEN_MS,
  SLOW_MS,
  TAP_MS,
  deadline,
  step,
  type Mic,
  type MicEffect,
  type MicEvent,
} from "../mic";

/** Plays events in order and keeps what each one asked for. */
function play(events: MicEvent[], from: Mic = CLOSED) {
  let mic = from;
  const effects: MicEffect[][] = [];
  for (const event of events) {
    const next = step(mic, event);
    mic = next.mic;
    effects.push(next.effects);
  }
  return { mic, effects, last: effects[effects.length - 1] };
}

const press = (now: number): MicEvent => ({ type: "PRESS", now });
const lift = (now: number): MicEvent => ({ type: "LIFT", now });
const opened = (attempt = 1): MicEvent => ({ type: "OPENED", attempt });
const recording = (now: number, attempt = 1): MicEvent => ({
  type: "RECORDING",
  attempt,
  now,
});

describe("a press", () => {
  it("opens the microphone, and listens only once it is recording", () => {
    const start = play([press(0)]);
    expect(start.mic).toMatchObject({ at: "opening", isSlow: false });
    expect(start.last).toEqual(["open"]);
    const open = play([opened()], start.mic);
    expect(open.mic.at).toBe("opening");
    expect(open.last).toEqual(["record"]);
    expect(play([recording(300)], open.mic).mic).toMatchObject({
      at: "listening",
      isHeld: true,
    });
  });

  it("finds it ready when it was opened ahead", () => {
    const ready = play([{ type: "WARM", now: 0 }, opened()]);
    expect(ready.mic.at).toBe("ready");
    const pressed = play([press(900)], ready.mic);
    expect(pressed.mic.at).toBe("opening");
    expect(pressed.last).toEqual(["record"]);
  });

  it("joins an opening on its way, with a fresh five seconds", () => {
    const { mic, last } = play([{ type: "WARM", now: 0 }, press(4_900)]);
    expect(mic).toMatchObject({ at: "opening", attempt: 1, since: 4_900 });
    expect(last).toEqual([]);
  });
});

describe("holding and tapping", () => {
  const listening = play([press(0), opened(), recording(200)]).mic;

  it("ends when a long hold is let go", () => {
    const { mic, last } = play([lift(200 + TAP_MS)], listening);
    expect(mic.at).toBe("finishing");
    expect(last).toEqual(["finish"]);
  });

  it("keeps listening after a tap, until the next one", () => {
    const tapped = play([lift(300)], listening);
    expect(tapped.mic).toMatchObject({ at: "listening", isHeld: false });
    expect(play([press(400)], tapped.mic).mic.at).toBe("listening");
    expect(play([press(2_000)], tapped.mic).last).toEqual(["finish"]);
  });

  it("goes on to listen when let go before it was ready", () => {
    const { mic } = play([press(0), lift(150), opened(), recording(900)]);
    expect(mic).toMatchObject({ at: "listening", isHeld: false });
  });

  it("counts as held when pressed again before it is ready", () => {
    const { mic } = play([
      press(0),
      lift(150),
      press(400),
      opened(),
      recording(900),
    ]);
    expect(mic).toMatchObject({ at: "listening", isHeld: true });
    expect(play([lift(3_000)], mic).last).toEqual(["finish"]);
  });

  it("counts as held when tapped, then held, as soon as it is recording", () => {
    const { mic, last } = play([lift(250), press(400)], listening);
    expect(mic).toMatchObject({ at: "listening", isHeld: true });
    expect(last).toEqual([]);
    expect(play([lift(3_000)], mic).last).toEqual(["finish"]);
  });

  it("takes a double tap for one tap, over the 400 ms or not", () => {
    for (const [down, up] of [
      [350, 420],
      [580, 700],
    ]) {
      const { mic, last } = play([lift(250), press(down), lift(up)], listening);
      expect(mic).toMatchObject({ at: "listening", isHeld: false });
      expect(last).toEqual([]);
      expect(play([press(2_000)], mic).last).toEqual(["finish"]);
    }
  });

  it("keeps listening when iOS takes the finger away", () => {
    const taken: MicEvent = { type: "LIFT", now: 5_000, isCancel: true };
    expect(play([taken], listening).mic).toMatchObject({
      at: "listening",
      isHeld: false,
    });
  });

  it("stops by itself after a minute", () => {
    const now = 200 + MAX_CLIP_MS;
    expect(play([{ type: "TICK", now: now - 1 }], listening).mic.at).toBe(
      "listening"
    );
    expect(play([{ type: "TICK", now }], listening).last).toEqual(["finish"]);
  });
});

describe("waiting too long", () => {
  it("says something friendly, then gives the button back", () => {
    const slow = play([press(0), { type: "TICK", now: SLOW_MS }]);
    expect(slow.mic).toMatchObject({ at: "opening", isSlow: true });
    const over = play([{ type: "TICK", now: OPEN_MS }], slow.mic);
    expect(over.mic).toMatchObject({ at: "closed", note: "slow" });
    expect(over.last).toEqual(["close"]);
  });

  it("ignores what a given-up opening does later", () => {
    const { mic } = play([
      press(0),
      { type: "TICK", now: OPEN_MS },
      press(6_000),
    ]);
    expect(mic.attempt).toBe(2);
    for (const late of [
      opened(1),
      recording(6_100, 1),
      { type: "NOT_OPENED", attempt: 1, why: "denied" },
      { type: "LOST", attempt: 1 },
      { type: "CLIP", attempt: 1 },
    ] satisfies MicEvent[]) {
      expect(step(mic, late)).toEqual({ mic, effects: [] });
    }
  });

  it("gives up on a file that never gets made", () => {
    const { mic } = play([
      press(0),
      opened(),
      recording(100),
      lift(1_000),
      { type: "TICK", now: 1_000 + FINISH_MS },
    ]);
    expect(mic).toMatchObject({ at: "closed", note: "broken" });
  });
});

describe("trying again after a refusal", () => {
  const no = (attempt: number, why: "denied" | "broken"): MicEvent => ({
    type: "NOT_OPENED",
    attempt,
    why,
  });
  const retried = play([
    press(0),
    no(1, "denied"),
    { type: "RETRY", now: 9_000 },
  ]);

  it("opens it, and listens to nobody", () => {
    expect(retried.last).toEqual(["open"]);
    const { mic, last } = play([opened(2)], retried.mic);
    expect(mic).toEqual({ at: "ready", attempt: 2 });
    expect(last).toEqual([]);
  });

  it("always says how it went", () => {
    expect(play([no(2, "denied")], retried.mic).mic).toMatchObject({
      at: "refused",
      why: "denied",
    });
    expect(play([no(2, "broken")], retried.mic).mic).toMatchObject({
      at: "closed",
      note: "broken",
    });
    expect(
      play([{ type: "TICK", now: 9_000 + OPEN_MS }], retried.mic).mic
    ).toMatchObject({ at: "closed", note: "slow" });
  });

  it("is only for a refusal", () => {
    expect(play([{ type: "RETRY", now: 0 }]).mic).toEqual(CLOSED);
  });
});

describe("no microphone", () => {
  it.each(["denied", "none"] as const)("%s, asked for by a press", (why) => {
    const refused = play([press(0), { type: "NOT_OPENED", attempt: 1, why }]);
    expect(refused.mic).toMatchObject({ at: "refused", why });
    // The next question needs the same help, and trying again still works.
    expect(play([{ type: "CLOSE" }], refused.mic).mic.at).toBe("refused");
    expect(play([press(9)], refused.mic).last).toEqual(["open"]);
  });

  it("says nothing when it was only opening ahead", () => {
    const { mic } = play([
      { type: "WARM", now: 0 },
      { type: "NOT_OPENED", attempt: 1, why: "denied" },
    ]);
    expect(mic).toMatchObject({ at: "closed", note: null });
  });

  it("is given back when a call takes it, or the app is left", () => {
    const listening = play([press(0), opened(), recording(200)]).mic;
    for (const event of [
      { type: "LOST", attempt: 1 },
      { type: "HIDDEN" },
    ] satisfies MicEvent[]) {
      const { mic, last } = play([event], listening);
      expect(mic).toMatchObject({ at: "closed", note: "lost" });
      expect(last).toEqual(["close"]);
    }
  });
});

it("hands over a clip once, and only when it was asked for", () => {
  const clip: MicEvent = { type: "CLIP", attempt: 1 };
  const finishing = play([press(0), opened(), recording(0), lift(900)]).mic;
  const done = play([clip, clip], finishing);
  expect(done.effects).toEqual([["close", "deliver"], []]);
  // The voice is about to speak: too late.
  expect(play([{ type: "CLOSE" }, clip], finishing).last).toEqual([]);
});

describe("whatever happens, in whatever order", () => {
  /** The same "random" every time, so a failure can be found again. */
  function dice(seed: number) {
    let a = seed;
    return (n: number) => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) % n;
    };
  }

  function randomEvent(roll: (n: number) => number, mic: Mic, now: number) {
    // Now and then from an opening long given up on.
    const attempt = Math.max(0, mic.attempt - (roll(4) === 0 ? 1 : 0));
    const events: MicEvent[] = [
      { type: "WARM", now },
      press(now),
      press(now),
      lift(now),
      { type: "RETRY", now },
      { type: "LIFT", now, isCancel: true },
      { type: "CLOSE" },
      { type: "HIDDEN" },
      { type: "TICK", now },
      { type: "OPENED", attempt },
      { type: "OPENED", attempt },
      { type: "NOT_OPENED", attempt, why: "denied" },
      { type: "NOT_OPENED", attempt, why: "broken" },
      { type: "RECORDING", attempt, now },
      { type: "RECORDING", attempt, now },
      { type: "RECORDER_BROKE", attempt },
      { type: "LOST", attempt },
      { type: "CLIP", attempt },
      { type: "NO_CLIP", attempt, why: "silent" },
    ];
    return events[roll(events.length)];
  }

  /** What can be on by the effects alone, whatever the state claims. */
  const isOnAfter = (isOn: boolean, effects: MicEffect[]) =>
    effects.reduce(
      (on, effect) =>
        effect === "open" ? true : effect === "close" ? false : on,
      isOn
    );

  it("always has a way out, and never leaves the microphone on", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 400; seed += 1) {
      const roll = dice(seed);
      let mic = CLOSED;
      let now = 0;
      let isOn = false;
      for (let i = 0; i < 60; i += 1) {
        now += roll(1_200);
        const { mic: next, effects } = step(mic, randomEvent(roll, mic, now));
        isOn = isOnAfter(isOn, effects);
        mic = next;
        seen.add(mic.at);
        if (mic.at === "closed" || mic.at === "refused")
          expect(isOn).toBe(false);
        if (effects.includes("deliver")) expect(mic.at).toBe("closed");

        // Left alone with nothing but the clock, it comes to a rest.
        let alone = mic;
        for (let ticks = 0; deadline(alone) !== null; ticks += 1) {
          expect(ticks).toBeLessThan(5);
          alone = step(alone, {
            type: "TICK",
            now: deadline(alone) ?? 0,
          }).mic;
        }
        expect(["closed", "ready", "refused"]).toContain(alone.at);
        // And from any rest, a press starts it.
        expect(step(alone, press(now)).mic.at).toBe("opening");
        // The voice can always have silence before it speaks.
        expect(["closed", "refused"]).toContain(
          step(mic, { type: "CLOSE" }).mic.at
        );
      }
    }
    expect([...seen].sort()).toEqual([
      "closed",
      "finishing",
      "listening",
      "opening",
      "ready",
      "refused",
      "warming",
    ]);
  });
});
