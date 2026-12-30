import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { trackGame } from "@/lib/analytics/trackGame";
import { playback } from "@/lib/shipwreck/playback";
import { SAVE_KEY } from "@/lib/shipwreck/save";
import { britannic } from "@/lib/shipwreck/ships/britannic";
import { carpathia } from "@/lib/shipwreck/ships/carpathia";
import { concordia } from "@/lib/shipwreck/ships/concordia";
import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { poseidon } from "@/lib/shipwreck/ships/poseidon";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { currentShipwreckSave, resetSaveStore } from "@/lib/shipwreck/useSave";
import Shipwreck, { PREVIEW_END_S } from "../Shipwreck";

jest.mock("@/lib/analytics/trackGame", () => ({ trackGame: jest.fn() }));
// The 3D scene needs WebGL: the tests cover the DOM UI over it.
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: () => () => null,
}));
jest.mock("@/components/update/useUpdateCheck", () => ({
  useUpdateCheck: () => ({ isUpdateReady: false }),
}));

beforeEach(() => {
  window.localStorage.clear();
  resetSaveStore();
});

/** Taps a ship in the picker, and lets the stage change to her (a moment
 *  after the tap, so her picture shows first). */
function pick(ship: ShipId) {
  jest.useFakeTimers();
  fireEvent.click(screen.getByTestId(`shipwreck-ship-${ship}`));
  act(() => {
    jest.advanceTimersByTime(300);
  });
  jest.useRealTimers();
}

describe("Shipwreck title screen", () => {
  it("shows the title, the parent line and a What's new link", () => {
    render(<Shipwreck />);
    expect(
      screen.getByRole("heading", { name: "Shipwreck" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("game-menu-open"));
    expect(screen.getByRole("link", { name: /What's new/ })).toHaveAttribute(
      "href",
      "/shipwreck/versions"
    );
    fireEvent.click(screen.getByTestId("game-menu-close"));
    // One screen (1.64): the ship, her grown-ups' line and every ship.
    expect(screen.getByRole("heading", { name: "Titanic" })).toBeVisible();
    expect(screen.getByText(/More than 1,500 people died/)).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-ship-titanic")).toBeChecked();
  });

  it("starts the real night: the HUD shows and the hooks say night", () => {
    render(<Shipwreck />);
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(screen.getByTestId("shipwreck-hud")).toBeInTheDocument();
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("11:40 PM");
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /11:40 PM — The iceberg scrapes along her right side/
    );
    fireEvent.click(screen.getByLabelText("Back to the title"));
    expect(window.__shipwreck?.getScreen()).toBe("title");
  });

  it("leaving the night clears a running walk", () => {
    render(<Shipwreck />);
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    act(() => playback.getState().startWalk());
    expect(playback.getState().walk.phase).toBe("deck");
    // The title's own setCamera also walks off: check leaveNight asks.
    const leave = jest.spyOn(playback.getState(), "leaveWalk");
    fireEvent.click(screen.getByLabelText("Back to the title"));
    expect(leave).toHaveBeenCalled();
    leave.mockRestore();
    expect(playback.getState().walk.phase).toBe("off");
    expect(playback.getState().camera).not.toBe("walk");
  });

  it("opens the What if? editor and starts a run with the chosen holes", () => {
    render(<Shipwreck />);
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(window.__shipwreck?.getScreen()).toBe("editor");
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-go")).toBeDisabled();
    fireEvent.click(screen.getByTestId("shipwreck-chip-fore-peak"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-hold1"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 holes"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(window.__shipwreck?.getScreen()).toBe("night");
  });

  it("exposes the screen to test hooks", () => {
    render(<Shipwreck />);
    expect(window.__shipwreck?.getScreen()).toBe("title");
  });

  it("saves when the page is hidden", () => {
    render(<Shipwreck />);
    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      fireEvent(document, new Event("visibilitychange"));
    });
    expect(window.localStorage.getItem(SAVE_KEY)).not.toBeNull();
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
  });
});

describe("Shipwreck: choosing the Lusitania", () => {
  it("plays her real afternoon on her own clock and words", () => {
    render(<Shipwreck />);
    pick("lusitania");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /A torpedo sank her in 18 minutes/
    );
    expect(playback.getState().ship).toBe("lusitania");
    expect(window.__shipwreck?.ship?.()).toBe("lusitania");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    // Her run starts 40 s before the hit: the torpedo's run-in.
    expect(playback.getState().t).toBe(-(lusitania.preRollS ?? 0));
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("2:09 PM");
    expect(screen.getByText("Just before the torpedo")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /2:09 PM — A torpedo is coming/
    );
    // Then the hit, at 2:10 PM.
    act(() => {
      playback.getState().pump(1000);
      playback.getState().seek(30);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("2:10 PM");
    expect(screen.getByText("Just hit by the torpedo")).toBeInTheDocument();
    expect(playback.getState().openings).toEqual(lusitania.realNight);
    // Her places.
    fireEvent.click(screen.getByTestId("shipwreck-places-button"));
    expect(
      screen.getByTestId("shipwreck-place-starboard-bunker")
    ).toHaveTextContent("Coal Bunker");
    expect(screen.queryByTestId("shipwreck-place-grand-staircase")).toBeNull();
  });

  it("remembers her, and her What if, apart from the Titanic's", () => {
    render(<Shipwreck />);
    pick("lusitania");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "lusitania"
    );
    // Two torpedoes (1.3): the real hit stays, a second at the turbines.
    fireEvent.click(screen.getByTestId("shipwreck-chip-turbine"));
    fireEvent.click(screen.getByTestId("shipwreck-portholes"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(playback.getState().openings.map((o) => o.compartmentId)).toContain(
      "turbine"
    );
    expect(playback.getState().hits).toHaveLength(2);
    fireEvent.click(screen.getByLabelText("Back to the title"));
    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      fireEvent(document, new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.ship).toBe("lusitania");
    expect(saved.whatIfByShip.lusitania).toEqual({
      ids: ["br1", "turbine"],
      portholesOpen: false,
    });
    expect(saved.lastWhatIf).toEqual([]);

    // Back to the Titanic: her own editor, as 1.0.
    pick("titanic");
    expect(playback.getState().ship).toBe("titanic");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /More than 1,500 people died/
    );
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "titanic"
    );
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
    expect(screen.getByTestId("shipwreck-preset-clear")).toBeInTheDocument();
  });

  it("counts the save's stickers on Ships (1.63)", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 3,
        seen: { realNight: true, endings: [], rammed: true },
        lastWhatIf: [],
        stars: { "carpathia-break": 3 },
      })
    );
    resetSaveStore();
    render(<Shipwreck />);
    fireEvent.click(screen.getByTestId("shipwreck-tab-things"));
    expect(
      screen.getByTestId("shipwreck-stickers-title-count")
    ).toHaveTextContent(/^3 \/ \d+$/);
  });

  it("starts on the ship the save chose, never the Titanic first", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, ship: "lusitania", lastWhatIf: ["br6"] })
    );
    playback.getState().reset();
    // Every run start and camera snap, with the ship on the stage then.
    const staged: string[] = [];
    const off = playback.subscribe((s, prev) => {
      if (s.snapId !== prev.snapId) staged.push(s.ship);
    });
    render(<Shipwreck />);
    off();
    expect(staged.length).toBeGreaterThan(0);
    expect(staged.every((id) => id === "lusitania")).toBe(true);
    // She is on the stage already: Last time is offered once another is.
    expect(screen.queryByTestId("shipwreck-last-ship")).toBeNull();
    expect(playback.getState().ship).toBe("lusitania");
  });
});

describe("Shipwreck: swapping ships in place (1.64)", () => {
  it("shows the new ship's name at once and drops the ones tapped past", () => {
    render(<Shipwreck />);
    jest.useFakeTimers();
    const staged: string[] = [];
    const off = playback.subscribe((s, prev) => {
      if (s.ship !== prev.ship) staged.push(s.ship);
    });
    for (const id of ["olympic", "vasa", "lexington"] as ShipId[])
      fireEvent.click(screen.getByTestId(`shipwreck-ship-${id}`));
    expect(screen.getByTestId("shipwreck-ship-name")).toHaveTextContent(
      "Lexington"
    );
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    off();
    jest.useRealTimers();
    expect(staged).toEqual(["lexington"]);
  });

  it("plays the ship just tapped, even before her model is up", () => {
    render(<Shipwreck />);
    fireEvent.click(screen.getByTestId("shipwreck-ship-lusitania"));
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(playback.getState().ship).toBe("lusitania");
  });

  it("has no Last time while a new player only browses", () => {
    render(<Shipwreck />);
    pick("vasa");
    pick("lexington");
    expect(screen.queryByTestId("shipwreck-last-ship")).toBeNull();
  });

  it("offers Last time once another ship is picked, and goes back to her", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, ship: "lusitania", lastWhatIf: [] })
    );
    playback.getState().reset();
    render(<Shipwreck />);
    pick("vasa");
    fireEvent.click(screen.getByTestId("shipwreck-last-ship"));
    expect(screen.getByTestId("shipwreck-ship-name")).toHaveTextContent(
      "Lusitania"
    );
  });
});

describe("Shipwreck: choosing the Edmund Fitzgerald (1.3)", () => {
  it("previews only her opening moment behind the title", () => {
    render(<Shipwreck />);
    pick("fitzgerald");
    expect(playback.getState().ship).toBe("fitzgerald");
    act(() => {
      for (let i = 0; i < 50 && !playback.getState().done; i += 1)
        playback.getState().pump(50);
    });
    expect(playback.getState().done).toBe(true);
    expect(playback.getState().computedT).toBeLessThanOrEqual(
      PREVIEW_END_S + 1
    );
  });

  it("plays her real storm on her own clock, words and places", () => {
    render(<Shipwreck />);
    pick("fitzgerald");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /all 29 of her crew died/
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real storm"
    );
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(playback.getState().t).toBe(0);
    expect(playback.getState().openings).toEqual(fitzgerald.realNight);
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("3:30 PM");
    expect(screen.getByText("Her first report")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^3:30 PM — Her captain radios the Arthur M. Anderson/
    );
    // Computed: her timeline is the last 10%, from 6:50 PM.
    act(() => {
      playback.getState().pump(60_000);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("6:50 PM");
    // 7:00 PM, three and a half hours into the storm.
    act(() => {
      playback.getState().seek(3.5 * 3600);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("7:00 PM");
    expect(screen.getByText("3 h 30 min into the storm")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("shipwreck-places-button"));
    for (const id of [
      "pilothouse",
      "bell",
      "cargo-hold-1",
      "ballast-tank",
      "engine-room",
      "hatch-crane",
    ])
      expect(screen.getByTestId(`shipwreck-place-${id}`)).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-place-bridge")).toBeNull();
  });

  it("her What if: spots and a calmer storm, remembered under her name", () => {
    render(<Shipwreck />);
    pick("fitzgerald");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "fitzgerald"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-hatch-1"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-shoal-3"));
    fireEvent.click(screen.getByTestId("shipwreck-storm-calmer"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(playback.getState().ship).toBe("fitzgerald");
    expect(playback.getState().openings).toEqual([
      fitzgerald.shoalOpenings![2],
    ]);
    expect(playback.getState().hits).toEqual([]);
    fireEvent.click(screen.getByLabelText("Back to the title"));
    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      fireEvent(document, new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.ship).toBe("fitzgerald");
    expect(saved.whatIfByShip.fitzgerald).toEqual({
      ids: ["hatch-1", "shoal-3"],
      storm: "calmer",
    });
    // Back in the editor: as she was left.
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-storm-calmer")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "1 leaky hatch · 1 shoal scrape"
    );
    // Like the real storm: her real spots, her real hull damage.
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(playback.getState().openings).toEqual(fitzgerald.realNight);
  });

  it("her real run shows no ending badge and records no ending as seen", () => {
    render(<Shipwreck />);
    pick("fitzgerald");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    act(() => {
      for (let i = 0; i < 400 && !playback.getState().done; i += 1)
        playback.getState().pump(50);
      playback.getState().seek(playback.getState().computedT);
    });
    expect(screen.getByTestId("shipwreck-end")).toBeInTheDocument();
    expect(document.querySelector(".sw-badge")).toBeNull();
    expect(currentShipwreckSave().seen.endings).toEqual([]);
  });
});

// CI's machines are slow at times, and this file draws the whole game.
jest.setTimeout(20_000);

describe("Shipwreck: choosing the Carpathia (1.4)", () => {
  it("plays her real morning on her own clock, words, places and side", async () => {
    render(<Shipwreck />);
    pick("carpathia");
    expect(playback.getState().ship).toBe("carpathia");
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real morning"
    );
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    // Her first two wakes run in from port for 40 s before 9:15 (Task 6).
    expect(playback.getState().t).toBe(-40);
    expect(playback.getState().openings).toEqual(carpathia.realNight);
    // Three torpedoes in her real run (two now, the U-boat's at 10:50).
    expect(playback.getState().hits).toHaveLength(3);
    expect(
      playback.getState().torpedoes.map((h) => [h.t, h.side, h.finisher])
    ).toEqual([
      [0, "port", false],
      [8, "port", false],
      [5700, "port", true],
    ]);
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("9:14 AM");
    expect(screen.getByText(/^Just before the torpedo/)).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^9:14 AM — Two torpedoes are coming!.*port side/
    );
    // The hit at 9:15 AM.
    act(() => {
      playback.getState().pump(60_000);
      playback.getState().seek(0.5);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("9:15 AM");
    expect(screen.getByText("Just hit by a torpedo")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^9:15 AM — A torpedo hits her port side, by her boiler room/
    );
    // 9:30 AM, a quarter of an hour on.
    act(() => {
      playback.getState().pump(60_000);
      playback.getState().seek(15 * 60);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("9:30 AM");
    expect(
      screen.getByText("15 min after the first torpedo")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("shipwreck-places-button"));
    for (const id of [
      "bridge",
      "boiler-room",
      "engine-room",
      "hold-5",
      "dining-saloon",
      "wireless-room",
    ])
      expect(screen.getByTestId(`shipwreck-place-${id}`)).toBeInTheDocument();
    // The water panel draws only the holes open by now: not the U-boat's
    // (it reads the store a few times a second).
    fireEvent.click(screen.getByTestId("shipwreck-panel-button"));
    const panel = screen.getByTestId("shipwreck-panel");
    const holesNow = () =>
      [...panel.querySelectorAll("[data-hole]")].map((h) =>
        h.getAttribute("data-hole")
      );
    await waitFor(() => expect(holesNow().length).toBeGreaterThan(0));
    const holes = holesNow();
    expect(holes).not.toContain("hold5");
    expect(screen.getByTestId("shipwreck-struck-side")).toHaveAttribute(
      "data-side",
      "port"
    );
  });

  it("her What if with only the U-boat's return counts down to it", () => {
    render(<Shipwreck />);
    pick("carpathia");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "carpathia"
    );
    fireEvent.click(screen.getByTestId("shipwreck-chip-boiler"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-engine"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("9:15 AM");
    expect(
      screen.getByText("1 h 35 min before the torpedo")
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /A calm summer morning at sea/
    );
    expect(currentShipwreckSave().whatIfByShip?.carpathia).toEqual({
      ids: ["finisher"],
    });
  });
});

describe("Shipwreck: each ship's paint, remembered (1.4)", () => {
  it("applies the saved livery when her ship is chosen, and her default otherwise", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        ship: "carpathia",
        lastWhatIf: [],
        liveryByShip: { carpathia: "cunard-1912", lusitania: "junk-0000" },
      })
    );
    playback.getState().reset();
    render(<Shipwreck />);
    expect(playback.getState().ship).toBe("carpathia");
    expect(playback.getState().livery).toBe("cunard-1912");
    expect(window.__shipwreck?.livery?.()).toBe("cunard-1912");
    // The Lusitania's saved id is junk: her default, the save untouched.
    pick("lusitania");
    expect(playback.getState().livery).toBe("war-1915");
    // The Titanic has paints too (1.7): her own by default.
    pick("titanic");
    expect(playback.getState().livery).toBe("white-star-1912");
    expect(screen.getByTestId("shipwreck-livery")).toBeTruthy();
    // Back to the Carpathia: her 1912 colours again.
    pick("carpathia");
    expect(playback.getState().livery).toBe("cunard-1912");
  });

  it("the paint button repaints her mid-run and remembers it", () => {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, ship: "lusitania", lastWhatIf: [] })
    );
    playback.getState().reset();
    render(<Shipwreck />);
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(playback.getState().livery).toBe("war-1915");
    fireEvent.click(screen.getByTestId("shipwreck-livery"));
    fireEvent.click(
      screen
        .getAllByTestId("shipwreck-paint")
        .find((p) => p.dataset.livery === "cunard-1907")!
    );
    expect(playback.getState().livery).toBe("cunard-1907");
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(currentShipwreckSave().liveryByShip).toEqual({
      lusitania: "cunard-1907",
    });
    // The hook paints her too (as the button does).
    act(() => window.__shipwreck?.setLivery?.("war-1915"));
    expect(playback.getState().livery).toBe("war-1915");
  });
});

describe("Shipwreck: choosing the Britannic (1.4)", () => {
  function hide() {
    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      fireEvent(document, new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
  }

  it("plays her real morning on her own clock, words and places", () => {
    render(<Shipwreck />);
    pick("britannic");
    expect(playback.getState().ship).toBe("britannic");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /A mine sank her in 55 minutes/
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real morning"
    );
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(playback.getState().t).toBe(0);
    expect(playback.getState().openings).toEqual(britannic.realNight);
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("8:12 AM");
    expect(screen.getByText("Just hit by the mine")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^8:12 AM — A mine explodes against her starboard side/
    );
    act(() => {
      playback.getState().pump(60_000);
      playback.getState().seek(18 * 60);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("8:30 AM");
    expect(screen.getByText("18 min after the mine")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("shipwreck-places-button"));
    for (const id of [
      "bridge",
      "hold-2",
      "boiler-room-6",
      "portholes",
      "gantry-davit",
      "turbine-room",
    ])
      expect(screen.getByTestId(`shipwreck-place-${id}`)).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-place-grand-staircase")).toBeNull();
  });

  it("ends her real morning with the real time beside the sim's", () => {
    render(<Shipwreck />);
    pick("britannic");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    act(() => {
      for (let i = 0; i < 400 && !playback.getState().done; i += 1)
        playback.getState().pump(50);
      playback.getState().seek(playback.getState().computedT);
    });
    const end = screen.getByTestId("shipwreck-end");
    expect(end).toHaveAttribute("data-outcome", "sank");
    expect(end).toHaveTextContent(
      "She sank at 9:07 AM, 55 minutes after the mine."
    );
  });

  it("her What if: mines and three toggles, remembered; then the Titanic's own editor", () => {
    render(<Shipwreck />);
    pick("britannic");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "britannic"
    );
    fireEvent.click(screen.getByTestId("whatif-portholes"));
    fireEvent.click(screen.getByTestId("whatif-doors"));
    fireEvent.click(screen.getByTestId("whatif-engines"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(playback.getState().ship).toBe("britannic");
    expect(playback.getState().openings.map((o) => o.compartmentId)).toContain(
      "hold3"
    );
    fireEvent.click(screen.getByLabelText("Back to the title"));
    hide();
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.ship).toBe("britannic");
    expect(saved.whatIfByShip.britannic).toEqual({
      ids: ["hold3"],
      portholesOpen: false,
      doorsClosed: true,
      enginesStopped: true,
    });
    // Back in her editor: as she was left.
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("whatif-doors")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByLabelText("Back to the title"));

    // Back to the Titanic: her own editor, as 1.0, none of the toggles.
    pick("titanic");
    expect(playback.getState().ship).toBe("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "titanic"
    );
    expect(screen.queryByTestId("whatif-doors")).toBeNull();
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
  });
});

describe("Shipwreck: choosing the Costa Concordia (1.9)", () => {
  function hide() {
    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      fireEvent(document, new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
  }

  it("plays her real night on her own clock, words and places", () => {
    render(<Shipwreck />);
    pick("concordia");
    expect(playback.getState().ship).toBe("concordia");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /This is the Costa Concordia, a cruise ship/
    );
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(playback.getState().openings).toEqual(concordia.realNight);
    expect(playback.getState().minT).toBeLessThan(0);
    // The run-in first, then the scrape at 9:45 PM.
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /She sails close to the island, all lit up/
    );
    act(() => {
      playback.getState().pump(60_000);
      playback.getState().seek(0);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("9:45 PM");
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^9:45 PM — She scrapes rocks! A long tear opens in her left side\./
    );
    act(() => {
      playback.getState().pump(60_000);
      playback.getState().seek(720);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("9:57 PM");
    expect(screen.getByText("12 min after the rocks")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("shipwreck-places-button"));
    for (const id of [
      "bridge",
      "the-rock",
      "motor-room",
      "generator-room",
      "lifeboat",
      "funnel",
      "pool",
    ])
      expect(screen.getByTestId(`shipwreck-place-${id}`)).toBeInTheDocument();
  });

  it("opens her paint box with one real paint and at least five fun ones", () => {
    render(<Shipwreck />);
    pick("concordia");
    fireEvent.click(screen.getByTestId("shipwreck-livery"));
    const tray = screen.getByTestId("shipwreck-paint-tray");
    expect(
      tray.querySelectorAll('[data-testid="shipwreck-paint-real"] button')
    ).toHaveLength(1);
    expect(
      tray.querySelectorAll('[data-testid="shipwreck-paint-fun"] button').length
    ).toBeGreaterThanOrEqual(5);
  });

  it("her What if: tears and the wind, remembered; the Titanic's editor is unchanged", () => {
    render(<Shipwreck />);
    pick("concordia");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "concordia"
    );
    fireEvent.click(screen.getByTestId("whatif-to-sea"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(playback.getState().ship).toBe("concordia");
    fireEvent.click(screen.getByLabelText("Back to the title"));
    hide();
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.ship).toBe("concordia");
    expect(saved.whatIfByShip.concordia).toEqual({
      ids: ["wtc8", "wtc7", "wtc6", "wtc5", "wtc4"],
      toSea: true,
    });
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("whatif-to-sea")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByLabelText("Back to the title"));
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "titanic"
    );
    expect(screen.queryByTestId("whatif-to-sea")).toBeNull();
  });
});

describe("Shipwreck: choosing the Poseidon (1.11)", () => {
  function hide() {
    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      fireEvent(document, new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
  }

  it("plays her night on her own clock: the wave coming, then the hit", async () => {
    render(<Shipwreck />);
    pick("poseidon");
    expect(playback.getState().ship).toBe("poseidon");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /^The Poseidon is not a real ship/
    );
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(playback.getState().openings).toEqual(poseidon.realNight);
    expect(playback.getState().waveRun).toEqual({
      variant: "real",
      smashed: true,
    });
    // Her roll lasts 25 s: a saved ×30 starts at ×10.
    expect(playback.getState().speed).toBe(10);
    // The run-in first (60 s), then the wave hits at 11:58 PM.
    expect(playback.getState().minT).toBe(-60);
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^11:57 PM — It's New Year's Eve\. The Poseidon is lit up from end to end\./
    );
    act(() => {
      playback.getState().pump(60_000);
      playback.getState().seek(0);
    });
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("11:58 PM");
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      /^11:58 PM — The wave hits her side! Windows break\./
    );
    // Keel up: the lean chip says so, and the clock keeps real time.
    act(() => playback.getState().seek(30));
    expect(screen.getByTestId("shipwreck-clock")).toHaveTextContent("11:58 PM");
    await waitFor(() =>
      expect(screen.getByText("Lean upside down")).toBeInTheDocument()
    );
    fireEvent.click(screen.getByTestId("shipwreck-places-button"));
    for (const id of [
      "bridge",
      "ballroom",
      "lobby",
      "engine-room",
      "funnel",
      "propeller",
      "lifeboat",
    ])
      expect(screen.getByTestId(`shipwreck-place-${id}`)).toBeInTheDocument();
    // She can be walked (1.27): the button is there.
    expect(screen.getByTestId("shipwreck-walk")).toBeInTheDocument();
  }, 30_000);

  it("opens her paint box with one real and at least five fun paints", () => {
    render(<Shipwreck />);
    pick("poseidon");
    fireEvent.click(screen.getByTestId("shipwreck-livery"));
    const tray = screen.getByTestId("shipwreck-paint-tray");
    expect(
      tray.querySelectorAll('[data-testid="shipwreck-paint-real"] button')
    ).toHaveLength(1);
    expect(
      tray.querySelectorAll('[data-testid="shipwreck-paint-fun"] button').length
    ).toBeGreaterThanOrEqual(5);
  });

  it("her time button offers two times: her night and the big wave by day", () => {
    render(<Shipwreck />);
    pick("poseidon");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    fireEvent.click(screen.getByTestId("shipwreck-time-button"));
    const times = screen
      .getAllByTestId("shipwreck-time")
      .map((b) => b.getAttribute("data-time"));
    expect(times).toEqual(["real", "storm-day"]);
    expect(
      screen.getByRole("button", { name: "Time: The big wave by day" })
    ).toBeInTheDocument();
  });

  it("her What if: the wave and the spots start her run, and are remembered", () => {
    render(<Shipwreck />);
    pick("poseidon");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "poseidon"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-ballroom"));
    fireEvent.click(screen.getByTestId("whatif-wave-smaller"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(window.__shipwreck?.getScreen()).toBe("night");
    expect(playback.getState().waveRun).toEqual({
      variant: "smaller",
      smashed: true,
    });
    expect(playback.getState().openings.map((o) => o.compartmentId)).toEqual([
      "ballroom",
    ]);
    fireEvent.click(screen.getByLabelText("Back to the title"));
    hide();
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.ship).toBe("poseidon");
    expect(saved.whatIfByShip.poseidon).toEqual({
      ids: ["ballroom"],
      wave: "smaller",
    });
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("whatif-wave-smaller")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "1 smashed spot"
    );
    // The Titanic's editor has none of it.
    fireEvent.click(screen.getByLabelText("Back to the title"));
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.queryByTestId("shipwreck-wave")).toBeNull();
  });

  it("the test hook starts her What if with a wave", () => {
    render(<Shipwreck />);
    pick("poseidon");
    act(() =>
      window.__shipwreck?.startWhatIf?.(
        ["vents"],
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        "ahead"
      )
    );
    expect(playback.getState().waveRun).toEqual({
      variant: "ahead",
      smashed: false,
    });
  });
});

describe("Shipwreck: Dive to her (the dive's ways in and out)", () => {
  /** The Titanic's real night, played to its end (the end card shows). */
  function realNightToEnd() {
    render(<Shipwreck />);
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    act(() => {
      for (let i = 0; i < 400 && !playback.getState().done; i += 1)
        playback.getState().pump(50);
      playback.getState().seek(playback.getState().computedT);
    });
    // She breaks in two and rests on the bottom.
    expect(screen.getByTestId("shipwreck-end")).toHaveAttribute(
      "data-outcome",
      "broke-in-two"
    );
  }
  const diveEvents = () =>
    (trackGame as jest.Mock).mock.calls.filter(
      ([name, props]) =>
        name === "shipwreck_camera" &&
        (props as { camera?: string }).camera === "dive"
    );
  beforeEach(() => (trackGame as jest.Mock).mockClear());

  it("dives from the end card, and Back up brings the end card back", () => {
    realNightToEnd();
    const buttons = screen
      .getByTestId("shipwreck-end")
      .querySelectorAll("button");
    // "Dive to her" first, then the wreckage, then "Look at the wreck".
    expect(buttons[0]).toHaveAttribute("data-testid", "shipwreck-dive");
    expect(buttons[1]).toHaveAttribute("data-testid", "shipwreck-float");
    expect(buttons[2]).toHaveAttribute("data-testid", "shipwreck-look");
    fireEvent.click(screen.getByTestId("shipwreck-dive"));
    expect(screen.queryByTestId("shipwreck-end")).toBeNull();
    expect(screen.getByTestId("shipwreck-dive-hud")).toBeInTheDocument();
    expect(playback.getState().camera).toBe("dive");
    expect(playback.getState().dive.from).toBe("end");
    // The night's HUD is hidden while diving.
    expect(screen.getByTestId("shipwreck-hud")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(diveEvents()).toHaveLength(1);

    fireEvent.click(screen.getByTestId("shipwreck-dive-leave"));
    expect(screen.queryByTestId("shipwreck-dive-hud")).toBeNull();
    expect(screen.getByTestId("shipwreck-end")).toBeInTheDocument();
    expect(playback.getState().camera).toBe("orbit");
    expect(playback.getState().playing).toBe(false);
  });

  it("floats on the wreckage from the end card, and Back brings the card back", () => {
    realNightToEnd();
    fireEvent.click(screen.getByTestId("shipwreck-float"));
    expect(screen.queryByTestId("shipwreck-end")).toBeNull();
    expect(screen.getByTestId("shipwreck-float-hud")).toBeInTheDocument();
    expect(playback.getState().camera).toBe("float");
    expect(screen.getByTestId("shipwreck-hud")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(trackGame).toHaveBeenCalledWith(
      "shipwreck_camera",
      expect.objectContaining({ camera: "float" })
    );
    fireEvent.click(screen.getByTestId("shipwreck-float-leave"));
    expect(screen.queryByTestId("shipwreck-float-hud")).toBeNull();
    expect(screen.getByTestId("shipwreck-end")).toBeInTheDocument();
    expect(playback.getState().float.on).toBe(false);
  });

  it("after Look at the wreck the rail's Dive takes the Walk button's place; Back up returns to the wreck view", () => {
    realNightToEnd();
    fireEvent.click(screen.getByTestId("shipwreck-look"));
    expect(screen.queryByTestId("shipwreck-walk")).toBeNull();
    fireEvent.click(screen.getByTestId("shipwreck-dive-rail"));
    expect(screen.getByTestId("shipwreck-dive-hud")).toBeInTheDocument();
    expect(playback.getState().dive.from).toBe("wreck");
    expect(diveEvents()).toHaveLength(1);
    const flyId = playback.getState().flyId;
    fireEvent.click(screen.getByTestId("shipwreck-dive-leave"));
    expect(screen.queryByTestId("shipwreck-dive-hud")).toBeNull();
    expect(screen.queryByTestId("shipwreck-end")).toBeNull();
    expect(playback.getState().camera).toBe("orbit");
    // The free camera flies back to the wreck view.
    expect(playback.getState().flyId).toBe(flyId + 1);
    expect(screen.getByTestId("shipwreck-dive-rail")).toBeInTheDocument();
    // Back in time: the story is not over, so Walk is back.
    act(() => playback.getState().seek(60));
    expect(screen.queryByTestId("shipwreck-dive-rail")).toBeNull();
    expect(screen.getByTestId("shipwreck-walk")).toBeInTheDocument();
  });

  it("saves a find once, the moment it is found, and the next dive starts with it", () => {
    realNightToEnd();
    fireEvent.click(screen.getByTestId("shipwreck-dive"));
    act(() => {
      playback.getState().diveArrived();
      playback.getState().foundDive("telemotor");
      playback.getState().foundDive("telemotor");
    });
    expect(currentShipwreckSave().found).toEqual({ titanic: ["telemotor"] });
    // Written at once (persist), not only when the page is hidden.
    expect(
      JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? "{}").found
    ).toEqual({ titanic: ["telemotor"] });
    fireEvent.click(screen.getByTestId("shipwreck-dive-leave"));
    fireEvent.click(screen.getByTestId("shipwreck-dive"));
    expect(playback.getState().dive.found).toEqual(["telemotor"]);
    // A scrub mid-dive ends it cleanly: the night's HUD is back.
    act(() => playback.getState().seek(60));
    expect(screen.queryByTestId("shipwreck-dive-hud")).toBeNull();
    expect(playback.getState().camera).toBe("orbit");
    expect(screen.getByTestId("shipwreck-hud")).not.toHaveAttribute(
      "aria-hidden"
    );
  });

  it("offers no dive on a run that floats", () => {
    render(<Shipwreck />);
    pick("titanic");
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-fore-peak"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    act(() => {
      for (let i = 0; i < 400 && !playback.getState().done; i += 1)
        playback.getState().pump(50);
      playback.getState().seek(playback.getState().computedT);
    });
    expect(screen.getByTestId("shipwreck-end")).toHaveAttribute(
      "data-outcome",
      "floated"
    );
    expect(screen.queryByTestId("shipwreck-dive")).toBeNull();
    fireEvent.click(screen.getByTestId("shipwreck-look"));
    expect(screen.queryByTestId("shipwreck-dive-rail")).toBeNull();
  });
});

describe("Shipwreck: ram mode (another ship bumps into her)", () => {
  function toEnd() {
    act(() => {
      for (let i = 0; i < 800 && !playback.getState().done; i += 1)
        playback.getState().pump(50);
      playback.getState().seek(playback.getState().computedT);
    });
  }

  it("the Fitzgerald bumps into the Titanic: two sims, both ships' end card", () => {
    render(<Shipwreck />);
    act(() => {
      window.__shipwreck?.setShip?.("titanic");
      window.__shipwreck?.setWreck?.("olympic");
      window.__shipwreck?.setRammer?.("fitzgerald");
    });
    expect(window.__shipwreck?.rammer?.()).toBe("fitzgerald");
    expect(currentShipwreckSave().rammer).toBe("fitzgerald");
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    // A ram run is not her real afternoon.
    expect(currentShipwreckSave().seen.realNight).toBe(false);
    const s = playback.getState();
    expect(s.ram?.kind).toBe("fitzgerald");
    expect(s.likeStory).toBe(false);
    expect(screen.getByTestId("shipwreck-caption")).toHaveTextContent(
      "The Fitzgerald steams straight at the Titanic's right side."
    );
    expect(window.__shipwreck?.getRamEnd?.()).toBeNull();
    toEnd();
    expect(playback.getState().rammerTrack?.frames.length).toBeGreaterThan(0);
    // The README's table: both stay afloat.
    expect(window.__shipwreck?.getRamEnd?.()).toEqual({
      rammer: "fitzgerald",
      target: "afloat",
      targetSank: false,
      rammerFate: "afloat",
      rammerSank: false,
    });
    const end = screen.getByTestId("shipwreck-end");
    expect(end).toHaveTextContent("Both ships stayed afloat!");
    expect(end).toHaveTextContent("It was an accident, and nobody was hurt.");
    expect(end).toHaveTextContent(/This never really happened/);
  });

  it("a struck ship on the floor is a wreck: sunk on the card, recorded sunk, divable", () => {
    render(<Shipwreck />);
    act(() => {
      window.__shipwreck?.setShip?.("lusitania");
      window.__shipwreck?.setWreck?.("olympic");
      window.__shipwreck?.setRammer?.("fitzgerald");
    });
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    toEnd();
    // The README's table: the Lusitania settles on the 20 m floor.
    expect(window.__shipwreck?.getRamEnd?.()?.target).toBe("floor");
    expect(window.__shipwreck?.getOutcome?.()).toBe("sank");
    const end = screen.getByTestId("shipwreck-end");
    expect(end).toHaveAttribute("data-outcome", "sank");
    expect(end).toHaveTextContent("The Lusitania sank");
    expect(screen.getByTestId("shipwreck-look")).toHaveTextContent(
      "Look at the wreck"
    );
    expect(screen.getByTestId("shipwreck-dive")).toBeInTheDocument();
    expect(currentShipwreckSave().seen.endings).toEqual(["sank"]);
  });

  it("the ram What if starts from the hook and is never saved", () => {
    render(<Shipwreck />);
    act(() => {
      window.__shipwreck?.setShip?.("olympic");
      window.__shipwreck?.setRammer?.("carpathia");
    });
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("whatif-ram")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Back to the title"));
    act(() => window.__shipwreck?.startRamWhatIf?.("br2", "port", true));
    const s = playback.getState();
    expect(s.ram).toEqual({
      kind: "carpathia",
      choice: { hitCompartmentId: "br2", side: "port", stopped: true },
    });
    expect(s.openings.length).toBeGreaterThan(0);
    expect(currentShipwreckSave().whatIfByShip?.olympic).toBeUndefined();
  });

  it("the aimed What if: the editor starts from the saved aim, Go keeps it", () => {
    render(<Shipwreck />);
    act(() => {
      window.__shipwreck?.setShip?.("olympic");
      window.__shipwreck?.setRammer?.("carpathia");
    });
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    // Nothing saved: square on at full speed.
    expect(screen.getByTestId("shipwreck-ram-aim")).toHaveAttribute(
      "data-angle",
      "90"
    );
    act(() => window.__shipwreck?.setRamAim?.(40, "br2", "slow"));
    expect(currentShipwreckSave().ramAim).toEqual({
      angleDeg: 40,
      speed: "slow",
    });
    const aim = screen.getByTestId("shipwreck-ram-aim");
    expect(aim).toHaveAttribute("data-angle", "40");
    expect(aim).toHaveAttribute("data-hit", "br2");
    expect(screen.getByTestId("shipwreck-ram-speed-slow")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(window.__shipwreck?.getRamBlow?.()).toBeNull();

    fireEvent.click(screen.getByTestId("shipwreck-ram-speed-half"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    const s = playback.getState();
    expect(s.ram).toEqual({
      kind: "carpathia",
      choice: {
        hitCompartmentId: "br2",
        side: "starboard",
        angleDeg: 40,
        speed: "half",
      },
    });
    // The aim is kept for the next crash, on any ship.
    expect(currentShipwreckSave().ramAim).toEqual({
      angleDeg: 40,
      speed: "half",
    });
    const blow = window.__shipwreck?.getRamBlow?.();
    expect(blow).toMatchObject({ angleDeg: 40, speed: "half" });
    expect(blow!.speedKn).toBeGreaterThan(0);
    expect(blow!.gashM).toBeGreaterThanOrEqual(0);
    expect(blow!.openings).toBe(s.openings.length);

    // Back to the editor on another ship: the kept aim.
    fireEvent.click(screen.getByLabelText("Back to the title"));
    act(() => {
      window.__shipwreck?.setShip?.("titanic");
      window.__shipwreck?.setWreck?.("olympic");
      window.__shipwreck?.setRammer?.("carpathia");
    });
    fireEvent.click(screen.getByTestId("shipwreck-what-if"));
    expect(screen.getByTestId("shipwreck-ram-aim")).toHaveAttribute(
      "data-angle",
      "40"
    );
    expect(screen.getByTestId("shipwreck-ram-speed-half")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("startRamWhatIf takes the angle and speed; a square, full blow saves none", () => {
    render(<Shipwreck />);
    act(() => {
      window.__shipwreck?.setShip?.("olympic");
      window.__shipwreck?.setRammer?.("fitzgerald");
    });
    act(() =>
      window.__shipwreck?.startRamWhatIf?.("br4", "port", false, 200, "slow")
    );
    expect(playback.getState().ram?.choice).toEqual({
      hitCompartmentId: "br4",
      side: "port",
      angleDeg: 160,
      speed: "slow",
    });
    expect(window.__shipwreck?.getRamBlow?.()).toMatchObject({
      angleDeg: 160,
      speed: "slow",
    });
    expect(currentShipwreckSave().ramAim).toEqual({
      angleDeg: 160,
      speed: "slow",
    });
    act(() =>
      window.__shipwreck?.startRamWhatIf?.(
        undefined,
        undefined,
        false,
        90,
        "full"
      )
    );
    expect(playback.getState().ram?.choice).toEqual({});
    expect(currentShipwreckSave().ramAim).toBeUndefined();
  });

  it("her own ship as rammer reads as HMS Hawke, and picking the rammer's ship drops it", () => {
    render(<Shipwreck />);
    act(() => {
      window.__shipwreck?.setShip?.("titanic");
      window.__shipwreck?.setWreck?.("olympic");
      window.__shipwreck?.setRammer?.("titanic");
    });
    expect(window.__shipwreck?.rammer?.()).toBe("hawke");
    act(() => window.__shipwreck?.setRammer?.("lusitania"));
    act(() => window.__shipwreck?.setShip?.("lusitania"));
    expect(window.__shipwreck?.rammer?.()).toBe("hawke");
    expect(currentShipwreckSave().rammer).toBeUndefined();
    // HMS Hawke plays the story as it is.
    act(() => window.__shipwreck?.setWreck?.("olympic"));
    fireEvent.click(screen.getByTestId("shipwreck-real-night"));
    expect(playback.getState().ram).toBeNull();
  });
});
