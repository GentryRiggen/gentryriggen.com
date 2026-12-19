import { renderHook } from "@testing-library/react";
import { playOnSilent } from "@/components/game-audio/audioSession";
import { hardpointOnSilent, hardpointSession } from "../onSilent";
import { useHardpointSound } from "../useHardpointSound";

type Nav = Navigator & { audioSession?: { type: string } };

describe("Hardpoint's Play on silent", () => {
  beforeEach(() => {
    window.localStorage.clear();
    hardpointOnSilent.resetMemory();
    playOnSilent.resetMemory();
    (navigator as Nav).audioSession = { type: "auto" };
  });
  afterEach(() => {
    delete (navigator as Nav).audioSession;
  });

  it("is on when nothing is saved, off only after an explicit off", () => {
    expect(hardpointSession()).toBe("playback");
    window.localStorage.setItem("hardpoint:ui:playOnSilent", "off");
    hardpointOnSilent.resetMemory();
    expect(hardpointSession()).toBe("ambient");
    window.localStorage.setItem("hardpoint:ui:playOnSilent", "on");
    hardpointOnSilent.resetMemory();
    expect(hardpointSession()).toBe("playback");
  });

  it("sets playback while Hardpoint is on screen and hands back on leaving", () => {
    const { unmount } = renderHook(() => useHardpointSound(null, false));
    expect((navigator as Nav).audioSession?.type).toBe("playback");
    unmount();
    // The other games' shared setting is off: ambient.
    expect((navigator as Nav).audioSession?.type).toBe("ambient");
  });
});
