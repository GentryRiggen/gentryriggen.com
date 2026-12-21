import { act, renderHook } from "@testing-library/react";
import { ROOT_UID } from "@/lib/wingworks/build/design";
import { SAVE_KEY, emptySave, type SaveData } from "@/lib/wingworks/save";
import { LOCK_KEY } from "@/lib/wingworks/tabLock";
import useWingworksStore from "../useWingworksStore";

function stored(): SaveData {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as SaveData;
}

function storedCurrent() {
  const s = stored();
  return s.planes.find((p) => p.id === s.current)!;
}

/** A blank plane (just the cockpit) so any free socket takes a part. */
function blank() {
  const hook = renderHook(() => useWingworksStore());
  act(() => hook.result.current.newPlane());
  return hook;
}

beforeEach(() => {
  localStorage.clear();
});

describe("useWingworksStore", () => {
  it("starts with the starter plane and saves it", () => {
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.ready).toBe(true);
    expect(result.current.design.name).toBe("Starter");
    expect(result.current.save.planes).toHaveLength(1);
  });

  it("persists a placed part to localStorage at once", () => {
    const { result } = blank();
    const before = storedCurrent().parts.length;
    let ok = false;
    act(() => {
      ok = result.current.place("propeller", ROOT_UID, "nose");
    });
    expect(ok).toBe(true);
    expect(result.current.design.parts).toHaveLength(before + 1);
    expect(storedCurrent().parts).toHaveLength(before + 1);
    expect(storedCurrent().parts.some((p) => p.part === "propeller")).toBe(
      true
    );
  });

  it("places the twin too while mirror is on, and not when off", () => {
    const { result } = blank();
    act(() => {
      result.current.place("wing-small", ROOT_UID, "wing-r");
    });
    expect(
      result.current.design.parts.filter((p) => p.part === "wing-small")
    ).toHaveLength(2);
    act(() => result.current.undo());
    act(() => result.current.setMirror(false));
    expect(stored().settings.mirror).toBe(false);
    act(() => {
      result.current.place("wing-small", ROOT_UID, "wing-r");
    });
    expect(
      result.current.design.parts.filter((p) => p.part === "wing-small")
    ).toHaveLength(1);
  });

  it("undo restores the design and persists it; redo puts it back", () => {
    const { result } = blank();
    const before = result.current.design.parts.length;
    act(() => {
      result.current.place("propeller", ROOT_UID, "nose");
    });
    expect(result.current.history.past).toHaveLength(1);
    act(() => result.current.undo());
    expect(result.current.design.parts).toHaveLength(before);
    expect(storedCurrent().parts).toHaveLength(before);
    act(() => result.current.redo());
    expect(storedCurrent().parts).toHaveLength(before + 1);
  });

  it("removes and rotates parts, saving each change", () => {
    const { result } = blank();
    act(() => {
      result.current.place("fuselage", ROOT_UID, "tail");
    });
    const uid = result.current.design.parts.find(
      (p) => p.part === "fuselage"
    )!.uid;
    act(() => result.current.rotate(uid));
    expect(storedCurrent().parts.find((p) => p.uid === uid)!.pose).toBe(1);
    act(() => result.current.remove(uid));
    expect(storedCurrent().parts.some((p) => p.uid === uid)).toBe(false);
  });

  it("deleting the current plane selects another", () => {
    const { result } = renderHook(() => useWingworksStore());
    const first = result.current.design.id;
    act(() => result.current.newPlane());
    const second = result.current.design.id;
    expect(second).not.toBe(first);
    act(() => result.current.deletePlane(second));
    expect(result.current.design.id).toBe(first);
    expect(stored().planes.map((p) => p.id)).toEqual([first]);
    expect(stored().current).toBe(first);
  });

  it("never leaves zero planes: deleting the last makes a new starter", () => {
    const { result } = renderHook(() => useWingworksStore());
    const only = result.current.design.id;
    act(() => result.current.deletePlane(only));
    expect(result.current.save.planes).toHaveLength(1);
    expect(result.current.design.id).not.toBe(only);
    expect(result.current.design.parts.length).toBeGreaterThan(5);
    expect(stored().planes).toHaveLength(1);
  });

  it("renaming trims to 24 characters and keeps a name when blank", () => {
    const { result } = renderHook(() => useWingworksStore());
    const id = result.current.design.id;
    act(() =>
      result.current.renamePlane(id, "   The Very Long Plane Name Indeed  ")
    );
    expect(result.current.design.name).toBe("The Very Long Plane Name");
    expect(storedCurrent().name).toBe("The Very Long Plane Name");
    act(() => result.current.renamePlane(id, "   "));
    expect(result.current.design.name).toBe("The Very Long Plane Name");
  });

  it("copies a plane and selects the copy", () => {
    const { result } = renderHook(() => useWingworksStore());
    const id = result.current.design.id;
    act(() => result.current.copyPlane(id));
    expect(result.current.save.planes).toHaveLength(2);
    expect(result.current.design.id).not.toBe(id);
    expect(result.current.design.parts).toEqual(
      result.current.save.planes[0].parts
    );
    expect(stored().current).toBe(result.current.design.id);
  });

  it("selecting a plane starts a fresh history", () => {
    const { result } = renderHook(() => useWingworksStore());
    const first = result.current.design.id;
    act(() => result.current.newPlane());
    act(() => {
      result.current.place("propeller", ROOT_UID, "nose");
    });
    act(() => result.current.selectPlane(first));
    expect(result.current.design.id).toBe(first);
    expect(result.current.history.past).toHaveLength(0);
    expect(stored().current).toBe(first);
  });

  it("never calls a grandfathered part new", () => {
    // A 0.3 plane's jet stays open for good; reaching 8 stars announces
    // only the rest of that tier.
    const save: SaveData = {
      ...emptySave(1),
      stars: { "crate-next-door": 3, "two-crates": 3, apples: 2 },
      extraParts: ["jet"],
      shownStars: 6,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.totalStars).toBeGreaterThanOrEqual(8);
    expect(result.current.unlocked.has("jet")).toBe(true);
    expect(result.current.pendingUnlocks).toEqual(["tank-wing", "skid"]);
  });

  it("locks when another tab holds the lock and writes nothing", () => {
    localStorage.setItem(
      LOCK_KEY,
      JSON.stringify({ id: "other-tab", at: Date.now() })
    );
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.locked).toBe(true);
    act(() => {
      result.current.place("propeller", ROOT_UID, "nose");
    });
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    act(() => result.current.takeOver());
    expect(result.current.locked).toBe(false);
  });

  it("saves on hide", () => {
    const { result } = renderHook(() => useWingworksStore());
    localStorage.removeItem(SAVE_KEY);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(stored().current).toBe(result.current.design.id);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
  });

  it("a save that fails sets saveFailed, and the next good save clears it", () => {
    const { result } = blank();
    expect(result.current.saveFailed).toBe(false);
    const spy = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation((key: string) => {
        if (key === SAVE_KEY) throw new Error("full");
      });
    act(() => {
      result.current.place("propeller", ROOT_UID, "nose");
    });
    expect(result.current.saveFailed).toBe(true);
    spy.mockRestore();
    act(() => {
      result.current.undo();
    });
    expect(result.current.saveFailed).toBe(false);
  });
});

describe("saveFailed when nothing can be written", () => {
  afterEach(() => jest.restoreAllMocks());

  it("is set at once when the device's storage is switched off", () => {
    const spy = jest
      .spyOn(window, "localStorage", "get")
      .mockImplementation(() => {
        throw new Error("SecurityError");
      });
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.ready).toBe(true);
    expect(result.current.saveFailed).toBe(true);
    act(() => result.current.takeOver());
    expect(result.current.saveFailed).toBe(true);
    spy.mockRestore();
  });

  it("is set when the stored save can't be read, so it is never written", () => {
    const spy = jest
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation((key: string) => {
        if (key === SAVE_KEY) throw new Error("unreadable");
        return null;
      });
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.saveFailed).toBe(true);
    act(() => {
      result.current.newPlane();
    });
    expect(result.current.saveFailed).toBe(true);
    spy.mockRestore();
  });

  it("another tab holding the save is not a failure", () => {
    localStorage.setItem(
      LOCK_KEY,
      JSON.stringify({ id: "other-tab", at: Date.now() })
    );
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.locked).toBe(true);
    expect(result.current.saveFailed).toBe(false);
  });
});

describe("swapCockpit", () => {
  it("swaps the cockpit as one undo step and saves it", () => {
    const { result } = renderHook(() => useWingworksStore());
    const before = result.current.design;
    let ok = false;
    act(() => {
      ok = result.current.swapCockpit("cockpit-big");
    });
    expect(ok).toBe(true);
    expect(result.current.design.parts[0].part).toBe("cockpit-big");
    expect(storedCurrent().parts[0].part).toBe("cockpit-big");
    expect(result.current.history.past).toHaveLength(1);
    act(() => result.current.undo());
    expect(result.current.design.parts).toEqual(before.parts);
  });
});

describe("progress", () => {
  it("keeps the best stars and finds once", () => {
    const { result } = renderHook(() => useWingworksStore());
    act(() => result.current.recordJob("apples", 1));
    act(() => result.current.recordJob("apples", 3));
    act(() => result.current.recordJob("apples", 2));
    expect(result.current.save.stars.apples).toBe(3);
    act(() => result.current.recordFound(["wreck", "wreck"]));
    expect(result.current.save.found).toEqual(["wreck"]);
    expect(stored().stars.apples).toBe(3);
    expect(result.current.totalStars).toBe(4);
  });

  it("holds new parts until they are shown", () => {
    const { result } = renderHook(() => useWingworksStore());
    expect(result.current.pendingUnlocks).toEqual([]);
    act(() => result.current.recordJob("apples", 2));
    expect(result.current.pendingUnlocks).toEqual([
      "wheels-big",
      "tank-big",
      "balloon",
      "parachute",
    ]);
    expect(result.current.unlocked.has("balloon")).toBe(true);
    act(() => result.current.markUnlocksShown());
    expect(result.current.pendingUnlocks).toEqual([]);
    expect(stored().shownStars).toBe(2);
  });

  it("the job is not saved", () => {
    const { result } = renderHook(() => useWingworksStore());
    act(() => result.current.setJob("glass"));
    expect(result.current.job).toBe("glass");
    expect(JSON.stringify(stored())).not.toContain("glass");
  });
});
