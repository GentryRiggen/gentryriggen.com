import { createPlaybackStore } from "@/lib/shipwreck/playback";
import { sceneHooks } from "../sceneHooks";

describe("the scene's test hooks", () => {
  it("report the story on the stage, never a ship with no wreck", () => {
    const store = createPlaybackStore();
    const hooks = sceneHooks(store);
    store.getState().setShip("icon");
    expect(hooks.getState().ship).toBe("icon");
    expect(hooks.getState().wreck).toBe("titanic");
    store.getState().setShip("icon", "poseidon");
    expect(hooks.getState().wreck).toBe("poseidon");
    store.getState().setShip("lusitania");
    expect(hooks.getState().wreck).toBe("lusitania");
  });
});
