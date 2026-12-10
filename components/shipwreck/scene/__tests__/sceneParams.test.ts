import { sceneLikeStory } from "@/components/shipwreck/scene/sceneParams";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { specFor } from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import type { SimRunner } from "@/lib/shipwreck/sim/run";

const params = (query: string) => new URLSearchParams(query);

/** A runner that never computes anything: only which ship was asked for. */
function idleRunner(): SimRunner {
  return {
    advance: () => false,
    done: false,
    progress: () => 0,
    track: () => ({
      frames: [],
      events: [],
      outcome: "floated",
      sankAtT: null,
      brokeAtT: null,
      breakX: null,
      endT: 10,
    }),
  } as unknown as SimRunner;
}

/**
 * Starts the scene's run as `SceneCheck` does and says which ship's sim
 * the playback asked for and whether it is a "Like the …" replay.
 */
function startScene(query: string, ship: ShipId, wreck: WreckId | null) {
  const asked: string[] = [];
  const store = createPlaybackStore({
    createRunner: (spec) => {
      asked.push(spec.id);
      return idleRunner();
    },
  });
  const spec = specFor(ship, wreck);
  store.getState().start(spec, spec.realNight, {
    likeStory: sceneLikeStory(params(query), ship, wreck),
  });
  return { asked, likeStory: store.getState().likeStory };
}

describe("sceneLikeStory", () => {
  it("is 'Like the …' for a ship with no wreck in her default story", () => {
    for (const ship of ["icon", "legend", "wonder"] as const) {
      expect(sceneLikeStory(params("scene"), ship, null)).toBe(true);
    }
  });

  it("is 'Like the …' for a ship with no wreck in a story she is put in", () => {
    expect(sceneLikeStory(params("scene"), "icon", "poseidon")).toBe(true);
    expect(sceneLikeStory(params("scene"), "wonder", "titanic")).toBe(true);
  });

  it("follows like=1 and like=0 when given", () => {
    expect(sceneLikeStory(params("scene&like=1"), "wonder", null)).toBe(true);
    expect(sceneLikeStory(params("scene&like=0"), "icon", null)).toBe(false);
    expect(sceneLikeStory(params("like=1"), "titanic", "lusitania")).toBe(true);
    expect(sceneLikeStory(params("like=0"), "titanic", "lusitania")).toBe(
      false
    );
  });

  it("does what a fresh save does in another ship's story ('Like the …')", () => {
    expect(sceneLikeStory(params("scene"), "titanic", "lusitania")).toBe(true);
  });

  it("is physics for a ship in her own story", () => {
    expect(sceneLikeStory(params("scene"), "titanic", null)).toBe(false);
    expect(sceneLikeStory(params("scene"), "titanic", "titanic")).toBe(false);
  });

  it("ignores a like value that is not 1 or 0", () => {
    expect(sceneLikeStory(params("like=yes"), "icon", null)).toBe(true);
    expect(sceneLikeStory(params("like="), "titanic", null)).toBe(false);
  });
});

describe("the scene's run", () => {
  it("replays the story's own ship for a no-wreck ship by default", () => {
    expect(startScene("scene", "icon", null)).toEqual({
      asked: ["titanic"],
      likeStory: true,
    });
    expect(startScene("scene&like=1", "legend", null)).toEqual({
      asked: ["poseidon"],
      likeStory: true,
    });
  });

  it("runs a no-wreck ship's own physics with like=0", () => {
    expect(startScene("scene&like=0", "icon", null)).toEqual({
      asked: ["icon"],
      likeStory: false,
    });
    expect(startScene("scene&like=0", "wonder", "titanic")).toEqual({
      asked: ["wonder"],
      likeStory: false,
    });
  });

  it("leaves the Titanic's own story alone whatever like says", () => {
    for (const q of ["scene", "scene&like=1", "scene&like=0"]) {
      expect(startScene(q, "titanic", null)).toEqual({
        asked: ["titanic"],
        likeStory: false,
      });
    }
  });
});
