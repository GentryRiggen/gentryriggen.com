import type { Session, SessionEvent } from "@/lib/floodgate/types";
import type { Once } from "@/lib/floodgate/voice/when";
import { createEar } from "../ear";
import type { FloodSound } from "../types";

function listen() {
  const played: string[] = [];
  const known = new Set<Once>(["gate", "flood", "tank"]);
  const sound: FloodSound = {
    play: (id) => played.push(id),
    world: () => undefined,
    say: () => undefined,
    hush: () => undefined,
  };
  const ear = createEar(sound, {
    has: (w) => known.has(w),
    add: (w) => known.add(w),
  });
  const s = {
    valley: { id: "creek", sources: [] },
    field: { green: new Float32Array(400), lava: new Float32Array(400) },
    mode: "play",
    goals: [],
    finds: [],
    t: 0,
    gate: 0,
    tank: 0,
  } as unknown as Session;
  return { ear, s, played };
}

test("a full tank brings its own gate; an empty one has the iron", () => {
  const { ear, s, played } = listen();
  ear.beat(s, "calm");
  ear.gate(0, 2);
  expect(played).toEqual(["gate-up"]);
  s.tank = 0.8;
  ear.beat(s, "calm");
  ear.gate(0, 2);
  ear.hear({ kind: "surge", size: 0.8 } as SessionEvent, s, "dig");
  expect(played).toEqual(["gate-up", "surge"]);
  ear.gate(0, 1);
  expect(played).toEqual(["gate-up", "surge", "gate-up"]);
});

test("stone sounds of stone, a duck of a duck, and drops of one, two, three", () => {
  jest.useFakeTimers();
  const { ear, s, played } = listen();
  const at = { x: 0, z: 0, size: 1 };
  ear.hear({ kind: "piled", ...at }, s, "stone");
  ear.hear({ kind: "piled", ...at }, s, "pile");
  ear.hear({ kind: "splash", thing: "duck", ...at }, s, "toy");
  ear.hear({ kind: "splash", thing: "barrel", ...at }, s, "toy");
  ear.drops(2);
  jest.runAllTimers();
  jest.useRealTimers();
  expect(played).toEqual([
    "stone",
    "pile",
    "quack",
    "splash",
    "drop-1",
    "drop-2",
  ]);
});

test("folk move in after the tune, and a fanfare follows, unless they leave", () => {
  jest.useFakeTimers();
  const { ear, s, played } = listen();
  const hear = (e: object) => ear.hear(e as SessionEvent, s, "dig");
  hear({ kind: "goal", goal: { id: "mill" } });
  hear({ kind: "grew" });
  hear({ kind: "rank", rank: 1 });
  expect(played).toEqual(["goal"]);
  jest.advanceTimersByTime(4000);
  expect(played).toEqual(["goal", "arrive", "rank"]);
  hear({ kind: "grew" });
  hear({ kind: "rank", rank: 2 });
  ear.close();
  jest.advanceTimersByTime(9000);
  jest.useRealTimers();
  expect(played).toHaveLength(3);
});
