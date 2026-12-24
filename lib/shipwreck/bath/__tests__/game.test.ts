import { createBathGame, type BathStore } from "../game";
import { MAX_POKES } from "../run";
import { TUB } from "../tub";
import type { SimRunner } from "../../sim/run";
import { fakeTrack } from "./fixtures";

function bath(outcome: "sank" | "floated" = "sank") {
  const make = jest.fn(
    () =>
      ({
        advance: () => true,
        track: () => fakeTrack(outcome),
      }) as unknown as SimRunner
  );
  return { game: createBathGame("titanic", "red", make), make };
}

function play(game: BathStore, seconds: number, dt = 0.1) {
  for (let s = 0; s < seconds; s += dt) game.getState().step(dt);
}

function playUntil(game: BathStore, phase: string) {
  for (let i = 0; i < 5000 && game.getState().phase !== phase; i += 1)
    game.getState().step(0.1);
  expect(game.getState().phase).toBe(phase);
}

const HOLE = { x: 0, y: 5, z: 3 };

describe("bath time", () => {
  it("sinks her, drains, fills and floats a fresh one", () => {
    const { game } = bath();
    game.getState().start("ice");
    expect(game.getState().phase).toBe("coming");
    playUntil(game, "sinking");
    expect(game.getState().clock).toBe(0);
    playUntil(game, "done");
    expect(game.getState()).toMatchObject({ sank: true, isFast: false });
    game.getState().pullPlug();
    playUntil(game, "empty");
    expect(game.getState().level).toBe(-TUB.depth);
    game.getState().again();
    expect(game.getState().phase).toBe("filling");
    playUntil(game, "float");
    expect(game.getState()).toMatchObject({ level: 0, track: null });
  });

  it("waits just short of her until her sinking is worked out", () => {
    let isReady = false;
    const game = createBathGame(
      "titanic",
      "own",
      () =>
        ({
          advance: () => isReady,
          track: () => fakeTrack(),
        }) as unknown as SimRunner
    );
    game.getState().start("duck");
    play(game, 20);
    expect(game.getState().phase).toBe("coming");
    expect(game.getState().clock).toBeLessThan(0);
    isReady = true;
    play(game, 1);
    expect(game.getState().phase).toBe("sinking");
  });

  it("lets water in only through holes, and lets her have more", () => {
    const { game, make } = bath("floated");
    game.getState().poke(HOLE);
    expect(game.getState().pokes).toHaveLength(0);
    game.getState().startPoking();
    game.getState().letWaterIn();
    expect(game.getState().phase).toBe("poke");
    game.getState().poke(HOLE);
    game.getState().letWaterIn();
    expect(make).toHaveBeenCalledWith("titanic", "holes", [HOLE]);
    playUntil(game, "done");
    expect(game.getState().sank).toBe(false);
    game.getState().pokeMore();
    expect(game.getState()).toMatchObject({ phase: "poke", pokes: [HOLE] });
    for (let i = 0; i < 30; i += 1) game.getState().poke(HOLE);
    expect(game.getState().pokes).toHaveLength(MAX_POKES);
  });

  it("pauses, goes faster, and takes no second trouble mid-way", () => {
    const { game, make } = bath();
    game.getState().start("splash");
    game.getState().start("ice");
    expect(make).toHaveBeenCalledTimes(1);
    playUntil(game, "sinking");
    game.getState().setPaused(true);
    play(game, 3);
    expect(game.getState().clock).toBe(0);
    game.getState().setPaused(false);
    game.getState().setFast(true);
    game.getState().step(1);
    expect(game.getState().clock).toBe(3);
  });

  it("changing the toy starts over and keeps the plastic", () => {
    const { game } = bath();
    game.getState().start("ice");
    playUntil(game, "sinking");
    game.getState().setShip("vasa");
    expect(game.getState()).toMatchObject({
      ship: "vasa",
      phase: "float",
      filament: "red",
      track: null,
    });
  });
});
