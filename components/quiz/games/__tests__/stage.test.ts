import { newClimber, type Climber } from "@/lib/quiz/games/ledges/climber";
import { LADDER } from "@/lib/quiz/games/ledges/facts";
import type { Run, Slot } from "@/lib/quiz/games/ledges/run";
import { seeded } from "@/lib/quiz/games/ledges/testing/bot";
import { createStage, type Stage } from "../ledges/stage";

/** They know every small sum, and take two seconds over it. */
const climber = (): Climber => ({
  ...newClimber(),
  isFound: true,
  rung: 2,
  pace: 2_000,
  best: 2,
  facts: Object.fromEntries(
    [...LADDER[0].ids, ...LADDER[1].ids].map((id, at) => [
      id,
      { right: 3, ms: 2_000, at },
    ])
  ),
});

function open(isCalm = false) {
  const stage = createStage(climber(), seeded(3));
  const sounds: string[] = [];
  const learned: Climber[] = [];
  const over: Run[] = [];
  stage.playTo({
    isCalm,
    onSound: (sound) => sounds.push(sound),
    onLearned: (one) => learned.push(one),
    onOver: (run) => over.push(run),
  });
  return { stage, sounds, learned, over };
}
const pass = (stage: Stage, ms: number) => {
  let frame = stage.tick(0);
  for (let left = ms; left > 0; left -= 16)
    frame = stage.tick(Math.min(16, left));
  return frame;
};
const right = (stage: Stage) => stage.get().run.asked.slot;
const wrong = (stage: Stage) => ((right(stage) + 1) % 3) as Slot;
/** Up until a ledge that runs out. */
function untilInk(stage: Stage) {
  while (stage.get().run.asked.inkMs === null) {
    pass(stage, 900);
    stage.pick(right(stage));
    pass(stage, 400);
  }
}

it("leaps at once, and lands on the ledge that was tapped", () => {
  const { stage, sounds, learned } = open();
  const slot = right(stage);
  stage.pick(slot);
  expect(stage.get().is).toBe("hopping");
  expect(sounds).toEqual(["hop"]);
  // Kept before he has landed, however it ends.
  expect(learned).toHaveLength(1);
  // Low and wide first, and tall in the air.
  expect(pass(stage, 48).tall).toBeLessThan(0.95);
  expect(pass(stage, 64).tall).toBeGreaterThan(1.05);
  const landed = pass(stage, 260);
  expect([landed.x, landed.y]).toEqual([slot, 1]);
  expect(landed.tall).toBeLessThan(0.9);
  expect(sounds).toEqual(["hop", "land"]);
  const still = pass(stage, 900);
  expect(still.tall).toBeCloseTo(1, 1);
  expect(still.camera).toBeCloseTo(1, 1);
});

it("takes the second tap of a double tap for nothing", () => {
  const { stage } = open();
  stage.pick(right(stage));
  pass(stage, 150);
  stage.pick(0);
  stage.pick(1);
  stage.pick(2);
  pass(stage, 400);
  expect(stage.get().run.height).toBe(1);
  expect(stage.get().is).toBe("asking");
});

it("drops a ledge for a wrong one, shows the sum, and goes on by itself", () => {
  const { stage, sounds } = open();
  for (let i = 0; i < 2; i += 1) {
    stage.pick(right(stage));
    pass(stage, 400);
  }
  const { sum } = stage.get().run.asked;
  stage.pick(wrong(stage));
  expect(stage.get().was?.asked.sum).toBe(sum);
  const down = pass(stage, 900);
  expect(down.y).toBe(1);
  expect(sounds.slice(-2)).toEqual(["crumble", "splat"]);
  // It is there long enough to be seen, and then a tap goes on.
  stage.goOn();
  expect(stage.get().is).toBe("missing");
  pass(stage, 200);
  stage.goOn();
  expect(stage.get().is).toBe("asking");
  stage.pick(wrong(stage));
  pass(stage, 3_100);
  expect(stage.get().is).toBe("asking");
});

it("runs dry, a moment later than it looks, and that is the end", () => {
  const { stage, sounds, over } = open();
  untilInk(stage);
  const ink = stage.get().run.asked.inkMs!;
  expect(pass(stage, ink / 2).ink).toBeCloseTo(0.5, 1);
  expect(sounds).not.toContain("drip");
  // All of it gone, but they are still in time.
  expect(pass(stage, ink / 2 + 60).ink).toBe(0);
  expect(sounds).toContain("drip");
  expect(stage.get().is).toBe("asking");
  pass(stage, 200);
  expect(stage.get().is).toBe("falling");
  stage.pick(right(stage));
  expect(pass(stage, 800).y).toBeLessThan(stage.get().run.height - 2);
  pass(stage, 400);
  expect(over).toHaveLength(1);
  expect(over[0].over).toBe("dry");
  pass(stage, 5_000);
  expect(over).toHaveLength(1);
});

it("runs out of nothing while the page is away", () => {
  const { stage, over } = open();
  untilInk(stage);
  const before = stage.tick(0).ink;
  stage.pause();
  pass(stage, 60_000);
  stage.pick(right(stage));
  expect(stage.tick(0).ink).toBe(before);
  stage.carryOn();
  expect(stage.get().is).toBe("asking");
  // One long frame is not a long time either.
  stage.tick(60_000);
  expect(over).toHaveLength(0);
  expect(stage.get().is).toBe("asking");
});

it("says so once when they pass their line", () => {
  const { stage, sounds } = open();
  for (let i = 0; i < 5; i += 1) {
    stage.pick(right(stage));
    pass(stage, 400);
  }
  expect(sounds.filter((sound) => sound === "best")).toHaveLength(1);
});

it("neither jumps nor glides for those who want it calm", () => {
  const { stage } = open(true);
  const places = new Set<string>();
  const slot = right(stage);
  stage.pick(slot);
  for (let ms = 0; ms < 900; ms += 16) {
    const { x, y, camera, wide, tall, tilt } = stage.tick(16);
    expect([wide, tall, tilt]).toEqual([1, 1, 0]);
    places.add(`${x} ${y} ${camera}`);
  }
  expect([...places]).toEqual(["1 0 0", `${slot} 1 1`]);
});
