import { act, renderHook } from "@testing-library/react";
import { SAVE_KEY, emptySave, foundOf, withFound } from "../save";
import { resetSaveStore, useShipwreckSave } from "../useSave";

beforeEach(() => {
  window.localStorage.clear();
  resetSaveStore();
});

describe("useShipwreckSave", () => {
  it("loads the stored save after mount", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...emptySave(), settings: { speed: 30 } })
    );
    const { result } = renderHook(() => useShipwreckSave());
    expect(result.current.save.settings).toEqual({
      sound: true,
      camera: "orbit",
    });
  });

  it("writes a stored v1 save back as v4 on persist, nothing lost", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        settings: { sound: false, camera: "orbit" },
        seen: { realNight: true, endings: ["sank"], walked: true },
        lastWhatIf: ["br6"],
        liveryByShip: { titanic: "white-star-1912" },
      })
    );
    const { result } = renderHook(() => useShipwreckSave());
    act(() => result.current.persist());
    expect(JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? "{}")).toEqual({
      v: 4,
      settings: { sound: false, camera: "orbit" },
      seen: { realNight: true, endings: ["sank"], walked: true },
      lastWhatIf: ["br6"],
      liveryByShip: { titanic: "white-star-1912" },
    });
  });

  it("writes an update on persist", () => {
    const { result } = renderHook(() => useShipwreckSave());
    act(() => {
      result.current.update((s) => ({
        ...s,
        settings: { ...s.settings, sound: false },
      }));
    });
    act(() => result.current.persist());
    expect(
      JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? "{}").settings.sound
    ).toBe(false);
  });

  it("never writes over a newer build's save", () => {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 5 }));
    const { result } = renderHook(() => useShipwreckSave());
    act(() => {
      result.current.update((s) => ({ ...s, lastWhatIf: ["x"] }));
    });
    act(() => result.current.persist());
    expect(window.localStorage.getItem(SAVE_KEY)).toBe('{"v":5}');
  });

  it("keeps another tab's finds on persist, here and in storage", () => {
    const { result } = renderHook(() => useShipwreckSave());
    // Another tab found the telemotor and saved after this tab loaded.
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify(withFound(emptySave(), "titanic", "telemotor"))
    );
    act(() => {
      result.current.update((s) => withFound(s, "titanic", "bow-name"));
    });
    act(() => result.current.persist());
    expect(foundOf(result.current.save, "titanic")).toEqual([
      "telemotor",
      "bow-name",
    ]);
    expect(
      JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? "{}").found
    ).toEqual({ titanic: ["telemotor", "bow-name"] });
  });

  it("stops writing once a newer build's save appears", () => {
    const { result } = renderHook(() => useShipwreckSave());
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 5 }));
    act(() => result.current.persist());
    window.localStorage.removeItem(SAVE_KEY);
    act(() => result.current.persist());
    expect(window.localStorage.getItem(SAVE_KEY)).toBeNull();
  });
});
