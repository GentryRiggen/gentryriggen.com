import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { defaultRamCompartmentId } from "@/lib/shipwreck/ram/ramSpec";
import type { ShipWhatIf } from "@/lib/shipwreck/save";
import { arizona } from "@/lib/shipwreck/ships/arizona";
import { britannic } from "@/lib/shipwreck/ships/britannic";
import { carpathia } from "@/lib/shipwreck/ships/carpathia";
import { concordia } from "@/lib/shipwreck/ships/concordia";
import { doria } from "@/lib/shipwreck/ships/doria";
import { empress } from "@/lib/shipwreck/ships/empress";
import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { specFor } from "@/lib/shipwreck/ships";
import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { mary } from "@/lib/shipwreck/ships/mary";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import { vasa } from "@/lib/shipwreck/ships/vasa";
import { normandie } from "@/lib/shipwreck/ships/normandie";
import { olympic } from "@/lib/shipwreck/ships/olympic";
import { poseidon } from "@/lib/shipwreck/ships/poseidon";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { isDeckOpening } from "@/lib/shipwreck/ships/types";
import {
  FINISHER_SPOT,
  simulate,
  whatIfOpenings,
  whatIfRealIds,
  whatIfSpots,
} from "@/lib/shipwreck/sim/run";
import { endWords, storyEndT } from "@/lib/shipwreck/story";
import WhatIfEditor, { REAL_NIGHT_IDS, realWhatIfIds } from "../WhatIfEditor";

function editor(spec = lusitania, initial: ShipWhatIf = { ids: [] }) {
  const onGo = jest.fn();
  render(
    <WhatIfEditor spec={spec} initial={initial} onBack={() => {}} onGo={onGo} />
  );
  return onGo;
}

describe("What if? for a torpedo ship (more than one hit, 1.3)", () => {
  it("offers her main spaces along the side for the hits, not the bunkers", () => {
    editor();
    const group = screen.getByRole("group", {
      name: "Where torpedoes hit",
    });
    const chips = within(group).getAllByRole("checkbox");
    expect(chips).toHaveLength(12);
    expect(screen.queryByTestId("shipwreck-chip-br1-stbd")).toBeNull();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    // The real afternoon to start with: the hit beside the front boiler room.
    expect(screen.getByTestId("shipwreck-chip-br1")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Hits: Boiler room 1"
    );
    expect(
      screen.getByText("Tap where torpedoes hit. Will she float?")
    ).toBeInTheDocument();
    // The plan from above shows her side bunkers.
    expect(screen.getByTestId("shipwreck-plan")).toBeInTheDocument();
  });

  it("takes two or three hits and goes with openings for every one", () => {
    const onGo = editor();
    fireEvent.click(screen.getByTestId("shipwreck-chip-turbine"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-br3"));
    for (const id of ["br1", "turbine", "br3"])
      expect(screen.getByTestId(`shipwreck-chip-${id}`)).toHaveAttribute(
        "aria-checked",
        "true"
      );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "3 torpedoes"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    const choice = onGo.mock.calls[0][0];
    expect(choice).toEqual({
      ids: ["br1", "turbine", "br3"],
      portholesOpen: true,
    });
    // Go builds openings for all of them: each hit opens its own room.
    const into = new Set(
      whatIfOpenings(lusitania, choice.ids).map((o) => o.compartmentId)
    );
    for (const id of ["br1", "turbine", "br3"]) expect(into).toContain(id);
    // Tapping a hit again takes it away; Clear takes them all.
    fireEvent.click(screen.getByTestId("shipwreck-chip-br3"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 torpedoes"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-go")).toBeDisabled();
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Choose where they hit"
    );
  });

  it("goes with the portholes as chosen (open by default); the real check is the real spot, portholes open", () => {
    const onGo = editor();
    const portholes = screen.getByTestId("shipwreck-portholes");
    const real = screen.getByTestId("shipwreck-preset-real");
    expect(portholes).toHaveAttribute("aria-pressed", "true");
    expect(real).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("shipwreck-chip-br1"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-turbine"));
    expect(real).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(portholes);
    expect(portholes).toHaveTextContent("Portholes shut");
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({
      ids: ["turbine"],
      portholesOpen: false,
    });
    // Like the real afternoon: back to the real spot, portholes open.
    fireEvent.click(real);
    expect(real).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: ["br1"],
      portholesOpen: true,
    });
  });

  it("remembers her last What if, one hit (a 1.1 save) or more, and never takes the Titanic's ids", () => {
    editor(lusitania, { ids: ["hold2"], portholesOpen: false });
    expect(screen.getByTestId("shipwreck-chip-hold2")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-portholes")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    cleanup();
    editor(lusitania, { ids: ["br1", "br3", "turbine"] });
    expect(
      within(screen.getByRole("group", { name: "Where torpedoes hit" }))
        .getAllByRole("checkbox")
        .filter((c) => c.getAttribute("aria-checked") === "true")
    ).toHaveLength(3);
  });

  it("falls back to the real spot for ids she has not got", () => {
    editor(lusitania, { ids: ["br6", "br5"] });
    expect(screen.getByTestId("shipwreck-chip-br1")).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });

  it("finds each ship's real damage", () => {
    expect(realWhatIfIds(lusitania)).toEqual(["br1"]);
    expect(whatIfOpenings(lusitania, ["br1"])).toEqual(lusitania.realNight);
    expect(REAL_NIGHT_IDS).toEqual([
      ...new Set(titanic.realNight.map((o) => o.compartmentId)),
    ]);
  });
});

describe("What if? for the Titanic (as 1.0)", () => {
  it("opens many holes, clears, and has no portholes", () => {
    const onGo = editor(titanic, { ids: [] });
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
    expect(screen.queryByTestId("shipwreck-plan")).toBeNull();
    expect(screen.queryByTestId("shipwreck-storm")).toBeNull();
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "6 holes"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-hold1"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-hold2"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({ ids: ["hold1", "hold2"] });
    // The shared picker: one checkbox per compartment.
    expect(
      screen
        .getAllByRole("checkbox", { checked: true })
        .map((b) => b.dataset.testid)
    ).toEqual(
      expect.arrayContaining(["shipwreck-chip-hold1", "shipwreck-chip-hold2"])
    );
  });
});

describe("What if? for a storm ship (the Fitzgerald)", () => {
  it("shows her spots, multi-select, and the storm, defaulting to the real storm", () => {
    editor(fitzgerald);
    const spots = whatIfSpots(fitzgerald);
    expect(spots).toHaveLength(25);
    const group = screen.getByRole("group", { name: "What lets the lake in" });
    const chips = within(group).getAllByRole("checkbox");
    expect(chips).toHaveLength(25);
    // Defaults: the real damage (every hatch leaking, the vents, her graze).
    const real = whatIfRealIds(fitzgerald);
    for (const id of spots)
      expect(screen.getByTestId(`shipwreck-chip-${id}`)).toHaveAttribute(
        "aria-checked",
        String(real.includes(id))
      );
    // And on the hull: each spot is a tap target.
    for (const id of spots)
      expect(screen.getByTestId(`shipwreck-spot-${id}`)).toBeInTheDocument();
    const storm = screen.getByRole("radiogroup", { name: "The storm" });
    expect(within(storm).getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByTestId("shipwreck-storm-real")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
  });

  it("toggles any number of spots and the storm, and goes with openings for all", () => {
    const onGo = editor(fitzgerald);
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    // No damage at all is still a question: every hatch sealed tight.
    expect(screen.getByTestId("shipwreck-go")).toBeEnabled();
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "No damage"
    );
    fireEvent.click(screen.getByTestId("shipwreck-spot-hatch-3"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-hatch-7"));
    fireEvent.click(screen.getByTestId("shipwreck-spot-vents"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-shoal-2"));
    fireEvent.click(screen.getByTestId("shipwreck-storm-calmer"));
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    const choice = onGo.mock.calls[0][0];
    expect(choice).toEqual({
      ids: ["hatch-3", "hatch-7", "vents", "shoal-2"],
      storm: "calmer",
    });
    const openings = whatIfOpenings(fitzgerald, choice.ids);
    const leaking = openings
      .filter(isDeckOpening)
      .filter((d) => d.kind === "hatch" && !d.tight)
      .map((d) => d.id);
    expect(leaking).toEqual(["hatch-3", "hatch-7"]);
    expect(openings.filter(isDeckOpening).some((d) => d.kind === "vent")).toBe(
      true
    );
    expect(openings.filter((o) => !isDeckOpening(o))).toEqual([
      fitzgerald.shoalOpenings![1],
    ]);
    // Like the real storm puts it all back.
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: whatIfRealIds(fitzgerald),
      storm: "real",
    });
  });

  it("remembers her spots and storm, even none at all", () => {
    editor(fitzgerald, { ids: ["hatch-2"], storm: "worse" });
    expect(screen.getByTestId("shipwreck-chip-hatch-2")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-chip-hatch-1")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(screen.getByTestId("shipwreck-storm-worse")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    cleanup();
    editor(fitzgerald, { ids: [], storm: "calmer" });
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "No damage"
    );
  });
});

describe("the end of a What if that never sinks", () => {
  it("an aft hit with her portholes shut floats steady, and the run ends", () => {
    const track = simulate(lusitania, whatIfOpenings(lusitania, ["tunnels"]), {
      portholesOpen: false,
    });
    expect(track.outcome).toBe("floated");
    expect(track.events.some((e) => e.kind === "floating-steady")).toBe(true);
    const words = endWords(track, lusitania, 3, { portholesOpen: false });
    expect(words.title).toBe("She stayed afloat!");
    expect(words.lines[0]).toMatch(/^With her portholes shut/);
    expect(storyEndT(track, true)).toBeLessThan(track.endT);
  });

  it("a hit far aft that breaks her in two says so", () => {
    const track = simulate(lusitania, whatIfOpenings(lusitania, ["tunnels"]));
    const words = endWords(track, lusitania, 3);
    expect(words.outcome).toBe("broke-in-two");
    expect(words.lines[0]).toMatch(
      /^She broke in two and sank \d+ minutes after the torpedo hit/
    );
    // Her stern went down first here: no line about the bow landing first.
    expect(words.lines).toHaveLength(1);
  });
});

describe("What if? for the Carpathia (her own torpedoes, the U-boat's return)", () => {
  const group = () =>
    screen.getByRole("group", { name: "Where torpedoes hit" });

  it("shows her nine spots plus the U-boat's return as its own big toggle, the real run to start", () => {
    editor(carpathia);
    const chips = within(group()).getAllByRole("checkbox");
    expect(chips).toHaveLength(9);
    // Bow first; no bunker chips, no finisher chip.
    expect(chips.map((c) => c.dataset.testid)).toEqual(
      [...whatIfSpots(carpathia)]
        .filter((id) => id !== FINISHER_SPOT)
        .reverse()
        .map((id) => `shipwreck-chip-${id}`)
    );
    expect(screen.queryByTestId("shipwreck-chip-finisher")).toBeNull();
    expect(screen.queryByTestId("shipwreck-chip-boiler-port")).toBeNull();
    // Each spot is a tap target on her side too.
    for (const id of whatIfSpots(carpathia).filter((x) => x !== FINISHER_SPOT))
      expect(screen.getByTestId(`shipwreck-comp-${id}`)).toBeInTheDocument();
    const fin = screen.getByTestId("shipwreck-finisher");
    expect(fin).toHaveAttribute("role", "switch");
    expect(fin).toHaveAttribute("aria-checked", "true");
    expect(fin).toHaveAccessibleName(
      "The U-boat comes back: a last torpedo at 10:50 AM"
    );
    expect(fin).toHaveTextContent("The U-boat comes back");
    // Defaults = the real run: the boiler room, the engine room, the U-boat.
    for (const id of whatIfSpots(carpathia).filter((x) => x !== FINISHER_SPOT))
      expect(screen.getByTestId(`shipwreck-chip-${id}`)).toHaveAttribute(
        "aria-checked",
        String(id === "boiler" || id === "engine")
      );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 torpedoes · then 10:50 AM"
    );
    // Her port side, her morning; no portholes (shut: R10).
    expect(
      screen.getByText("Tap where torpedoes hit her port side. Will she float?")
    ).toBeInTheDocument();
    expect(screen.getByText(/Torpedoes come from port/)).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveTextContent(
      "Like the real morning"
    );
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
    expect(screen.getByTestId("shipwreck-struck-side")).toHaveAttribute(
      "data-side",
      "port"
    );
  });

  it("goes with only the U-boat's return; Clear clears the spots and the U-boat", () => {
    const onGo = editor(carpathia);
    fireEvent.click(screen.getByTestId("shipwreck-chip-boiler"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-engine"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Only the 10:50 AM torpedo"
    );
    expect(screen.getByTestId("shipwreck-go")).toBeEnabled();
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({ ids: [FINISHER_SPOT] });
    // Its holes open at 10:50 AM, in No. 5 hold, on her port side.
    const holes = whatIfOpenings(carpathia, [FINISHER_SPOT]);
    expect(holes.every((o) => "t" in o && o.t === 5700)).toBe(true);
    fireEvent.click(screen.getByTestId("shipwreck-finisher"));
    expect(screen.getByTestId("shipwreck-finisher")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(screen.getByTestId("shipwreck-go")).toBeDisabled();
    fireEvent.click(screen.getByTestId("shipwreck-chip-hold1"));
    fireEvent.click(screen.getByTestId("shipwreck-finisher"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Hits: Hold 1 · then 10:50 AM"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-finisher")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(
      within(group())
        .getAllByRole("checkbox")
        .filter((c) => c.getAttribute("aria-checked") === "true")
    ).toHaveLength(0);
    expect(screen.getByTestId("shipwreck-go")).toBeDisabled();
    // Like the real morning puts it all back.
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: [...whatIfRealIds(carpathia)],
    });
  });

  it("remembers her saved ids, the U-boat's return among them, and drops ids she has not got", () => {
    editor(carpathia, { ids: ["hold2", FINISHER_SPOT, "br1", "junk"] });
    expect(screen.getByTestId("shipwreck-chip-hold2")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-finisher")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Hits: Hold 2 · then 10:50 AM"
    );
    cleanup();
    // Only junk: back to the real run.
    editor(carpathia, { ids: ["br1", "turbine"] });
    expect(screen.getByTestId("shipwreck-chip-boiler")).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });

  it("keeps the Lusitania's words and her portholes (1.1)", () => {
    editor(lusitania);
    expect(
      screen.getByText("Tap where torpedoes hit. Will she float?")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Torpedoes come from starboard/)
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-portholes")).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-finisher")).toBeNull();
    expect(screen.queryByTestId("shipwreck-struck-side")).toBeNull();
  });
});

describe("What if? for a mine ship (the Britannic, 1.4)", () => {
  it("offers her starboard spots, multi-select, starting from the real mine", () => {
    editor(britannic);
    const group = screen.getByRole("group", { name: "Where mines hit" });
    const chips = within(group).getAllByRole("checkbox");
    expect(chips.map((c) => c.dataset.testid)).toEqual(
      [...whatIfSpots(britannic)].reverse().map((id) => `shipwreck-chip-${id}`)
    );
    // Not the double skin's voids: a mine there is a spot's own choice.
    expect(screen.queryByTestId("shipwreck-chip-br4-stbd")).toBeNull();
    expect(screen.getByTestId("shipwreck-chip-hold3")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-chip-hold2")).toHaveAccessibleName(
      "Hold 2: no mine"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Mine: Hold 3"
    );
    expect(
      screen.getByText(
        "Tap where mines hit, and what was open. Will she float?"
      )
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    // The torpedo ship's porthole button is hers, not this one.
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("has three picture toggles, on for the real morning, each with a help line", () => {
    editor(britannic);
    const cases = [
      ["whatif-portholes", "Portholes open: tap to shut them"],
      ["whatif-doors", "A watertight door stuck open: tap to close every door"],
      [
        "whatif-engines",
        "Running for the island of Kea: tap to stop her engines at once",
      ],
    ] as const;
    for (const [id, aria] of cases) {
      const b = screen.getByTestId(id);
      expect(b).toHaveAttribute("aria-pressed", "true");
      expect(b).toHaveAccessibleName(aria);
      // A picture, and a help line under it tied to the button.
      expect(b.querySelector("svg")).not.toBeNull();
      const help = document.getElementById(b.getAttribute("aria-describedby")!);
      expect(help?.textContent?.length).toBeGreaterThan(20);
    }
    fireEvent.click(screen.getByTestId("whatif-doors"));
    expect(screen.getByTestId("whatif-doors")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.getByTestId("whatif-doors")).toHaveAccessibleName(
      "Every watertight door closed: tap to leave one stuck open"
    );
    expect(screen.getByTestId("whatif-doors")).toHaveTextContent(
      "Doors closed"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("goes with her mines and toggles; Like the real morning puts every one back", () => {
    const onGo = editor(britannic);
    fireEvent.click(screen.getByTestId("shipwreck-chip-br4"));
    fireEvent.click(screen.getByTestId("whatif-portholes"));
    fireEvent.click(screen.getByTestId("whatif-doors"));
    fireEvent.click(screen.getByTestId("whatif-engines"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 mines"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: ["hold3", "br4"],
      portholesOpen: false,
      doorsClosed: true,
      enginesStopped: true,
    });
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    for (const id of ["whatif-portholes", "whatif-doors", "whatif-engines"])
      expect(screen.getByTestId(id)).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: ["hold3"],
      portholesOpen: true,
      doorsClosed: false,
      enginesStopped: false,
    });
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-go")).toBeDisabled();
  });

  it("remembers her last What if, toggles and all", () => {
    editor(britannic, {
      ids: ["br6", "titanic-only"],
      portholesOpen: false,
      doorsClosed: true,
    });
    expect(screen.getByTestId("shipwreck-chip-br6")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-chip-hold3")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(screen.getByTestId("whatif-portholes")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.getByTestId("whatif-doors")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    // Missing: running for Kea, as she did.
    expect(screen.getByTestId("whatif-engines")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("leaves the other ships' editors without her toggles", () => {
    for (const spec of [titanic, lusitania, fitzgerald]) {
      editor(spec);
      expect(screen.queryByTestId("whatif-portholes")).toBeNull();
      expect(screen.queryByTestId("whatif-doors")).toBeNull();
      expect(screen.queryByTestId("whatif-engines")).toBeNull();
      cleanup();
    }
  });
});

describe("What if? for a rocks ship (the Costa Concordia, 1.9)", () => {
  it("offers her compartments to tear (multi-select), from the real night", () => {
    editor(concordia);
    const group = screen.getByRole("group", {
      name: "Where the rock tears her left side",
    });
    const chips = within(group).getAllByRole("checkbox");
    // The nine named spaces get chips; her workrooms are tapped on the hull.
    expect(chips.map((c) => c.dataset.testid)).toEqual(
      [...whatIfSpots(concordia)]
        .reverse()
        .filter((id) => !/^wtc(9|1[0-8])$/.test(id))
        .map((id) => `shipwreck-chip-${id}`)
    );
    expect(chips).toHaveLength(9);
    for (const id of whatIfRealIds(concordia))
      expect(screen.getByTestId(`shipwreck-chip-${id}`)).toHaveAttribute(
        "aria-checked",
        "true"
      );
    expect(screen.getByTestId("shipwreck-chip-wtc3")).toHaveAccessibleName(
      "Stores: not torn"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "5 tears"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByTestId("shipwreck-chip-wtc3"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "6 tears"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    // None of the other ships' toggles.
    expect(screen.queryByTestId("whatif-doors")).toBeNull();
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
  });

  it("has one picture toggle for the wind, with a help line", () => {
    const onGo = editor(concordia);
    const b = screen.getByTestId("whatif-to-sea");
    expect(b).toHaveAttribute("aria-pressed", "false");
    expect(b).toHaveAccessibleName(
      "The wind blows her back to the island: tap to blow her out to sea"
    );
    expect(b.querySelector("svg")).not.toBeNull();
    const help = document.getElementById(b.getAttribute("aria-describedby")!);
    expect(help?.textContent?.length).toBeGreaterThan(20);
    fireEvent.click(b);
    expect(b).toHaveAttribute("aria-pressed", "true");
    expect(b).toHaveTextContent("Wind out to sea");
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: whatIfRealIds(concordia),
      toSea: true,
    });
    // Like the real night puts the wind back.
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    expect(b).toHaveAttribute("aria-pressed", "false");
  });

  it("lets her go with no tear at all, and remembers her last choice", () => {
    const onGo = editor(concordia, { ids: ["wtc4"], toSea: true });
    expect(screen.getByTestId("whatif-to-sea")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "1 tear"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-go")).not.toBeDisabled();
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "No tear: she sails past"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({ ids: [], toSea: true });
  });
});

describe("What if? for a wave ship (the Poseidon, 1.11)", () => {
  const SPOTS = [
    "stern",
    "aft-win",
    "mid-win",
    "vents",
    "ballroom",
    "fwd-win",
    "lobby",
  ];

  it("offers seven spot pictures and the three-way wave chip, all seven on", () => {
    editor(poseidon);
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "poseidon"
    );
    const group = screen.getByRole("group", { name: "What the wave smashes" });
    const chips = within(group).getAllByRole("checkbox");
    expect(chips).toHaveLength(7);
    for (const id of SPOTS) {
      const chip = screen.getByTestId(`shipwreck-chip-${id}`);
      expect(chip).toHaveAttribute("aria-checked", "true");
      // A picture, then a few words.
      expect(chip.querySelector("svg")).not.toBeNull();
    }
    expect(screen.getByTestId("shipwreck-chip-ballroom")).toHaveAccessibleName(
      "The ballroom dome: the wave smashes it"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "7 smashed spots"
    );
    // The wave chip: real to start with, each labelled, one help line.
    const chip = screen.getByRole("radiogroup", { name: "The wave" });
    expect(within(chip).getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByTestId("whatif-wave-real")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("whatif-wave-smaller")).toHaveAccessibleName(
      "Smaller wave: half as tall, hits her side"
    );
    expect(screen.getByTestId("whatif-wave-ahead")).toHaveAccessibleName(
      "Wave from ahead: the giant wave comes at her bow instead of her side"
    );
    expect(chip).toHaveAccessibleDescription(
      "On the real night a giant wave hit her left side."
    );
    // The picture on the hull gives the same seven spots.
    for (const id of SPOTS)
      expect(screen.getByTestId(`shipwreck-spot-${id}`)).toBeInTheDocument();
    // No other ship's toggles.
    expect(screen.queryByTestId("shipwreck-storm")).toBeNull();
    expect(screen.queryByTestId("whatif-to-sea")).toBeNull();
    expect(screen.queryByTestId("shipwreck-portholes")).toBeNull();
  });

  it("goes with the chosen spots and wave", () => {
    const onGo = editor(poseidon);
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Nothing smashed"
    );
    // Nothing smashed is a fair question: Go stays on.
    expect(screen.getByTestId("shipwreck-go")).toBeEnabled();
    fireEvent.click(screen.getByTestId("shipwreck-chip-ballroom"));
    fireEvent.click(screen.getByTestId("shipwreck-spot-vents"));
    fireEvent.click(screen.getByTestId("whatif-wave-smaller"));
    expect(screen.getByTestId("whatif-wave-smaller")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 smashed spots"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({
      ids: ["ballroom", "vents"],
      wave: "smaller",
    });
    expect(
      whatIfOpenings(poseidon, ["ballroom", "vents"], "smaller").length
    ).toBeGreaterThan(0);
  });

  it("remembers her last choice, and the real preset puts it all back", () => {
    const onGo = editor(poseidon, { ids: [], wave: "ahead" });
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Nothing smashed"
    );
    expect(screen.getByTestId("whatif-wave-ahead")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({
      ids: whatIfRealIds(poseidon),
      wave: "real",
    });
  });

  it("leaves the other ships' editors without a wave", () => {
    editor(concordia);
    expect(screen.queryByTestId("shipwreck-wave")).toBeNull();
    expect(screen.queryByTestId("whatif-wave-real")).toBeNull();
  });
});

describe("What if? for the Queen Mary's giant wave (her R8)", () => {
  it("shows only the wave chooser: no plan, no spots, no Clear", () => {
    editor(mary);
    expect(
      screen.getByText("Choose the wave. Will she roll back up?")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-diagram-body")).toBeNull();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryByTestId("shipwreck-preset-clear")).toBeNull();
    expect(screen.queryByText(/smashes/)).toBeNull();
    const chooser = screen.getByRole("radiogroup", { name: "The wave" });
    expect(within(chooser).getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByTestId("whatif-wave-smaller")).toHaveTextContent(
      "A wave half as tall: she only leans a little."
    );
    expect(screen.getByTestId("whatif-wave-ahead")).toHaveTextContent(
      "From ahead: she climbs over it."
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Real wave"
    );
  });

  it("goes with the chosen wave, and the real preset puts it back", () => {
    const onGo = editor(mary);
    fireEvent.click(screen.getByTestId("whatif-wave-ahead"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Wave from ahead"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({ ids: [], wave: "ahead" });
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({ ids: [], wave: "real" });
  });
});

describe("What if? for the Vasa's gusts (her R7)", () => {
  it("shows her three switches with their spoken words, no spots", () => {
    editor(vasa, { ids: [], portholesOpen: true });
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    const group = screen.getByRole("group", {
      name: "Her gunports, her ballast and the wind",
    });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Gunports open",
      "Ballast as it was",
      "Gusts",
    ]);
    for (const b of buttons) expect(b).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("whatif-gust-gunports")).toHaveAccessibleName(
      "Gunports open, as on the real afternoon: tap to shut them"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "The real afternoon"
    );
  });

  it("goes with her gunports shut, and the real preset puts every switch back", () => {
    const onGo = editor(vasa, { ids: [], portholesOpen: true });
    const ports = screen.getByTestId("whatif-gust-gunports");
    fireEvent.click(ports);
    expect(ports).toHaveTextContent("Gunports shut");
    expect(ports).toHaveAttribute("aria-pressed", "false");
    expect(ports).toHaveAccessibleName(
      "Gunports shut: tap to open them, as on the real afternoon"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Gunports shut"
    );
    fireEvent.click(screen.getByTestId("whatif-gust-gusts"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: [],
      portholesOpen: false,
      ballast: false,
      gusts: false,
    });
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: [],
      portholesOpen: true,
      ballast: false,
      gusts: true,
    });
  });

  it("gives a ship in her afternoon only the gusts", () => {
    editor(specFor("titanic", "vasa"), { ids: [], portholesOpen: true });
    const group = screen.getByRole("group", { name: "The wind" });
    expect(within(group).getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByTestId("whatif-gust-gunports")).toBeNull();
    expect(screen.queryByTestId("whatif-gust-ballast")).toBeNull();
  });
});

describe("What if? for a collision ship (the Olympic, spec R16)", () => {
  it("offers her compartments as HMS Hawke's bow chips, from the real afternoon", () => {
    const onGo = editor(olympic, { ids: [] });
    expect(screen.getByTestId("shipwreck-editor")).toHaveAttribute(
      "data-ship",
      "olympic"
    );
    expect(
      screen.getByText("Tap where HMS Hawke's bow hits. Will she float?")
    ).toBeInTheDocument();
    const group = screen.getByRole("group", {
      name: "Where HMS Hawke's bow hits",
    });
    // Her real afternoon: the back peak and the back shaft tunnel.
    expect(realWhatIfIds(olympic)).toEqual(["aft-peak", "tunnel-2"]);
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 holes"
    );
    expect(
      within(group).getByTestId("shipwreck-chip-tunnel-2")
    ).toHaveAccessibleName("Back shaft tunnel: HMS Hawke's bow hits here");
    expect(
      within(group).getByTestId("shipwreck-chip-hold1")
    ).toHaveAccessibleName("Hold 1: not hit");
    const real = screen.getByTestId("shipwreck-preset-real");
    expect(real).toHaveTextContent("Like the real afternoon");
    expect(real).toHaveAccessibleName(
      "Like the real afternoon: two compartments open at her back end"
    );
    expect(real).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("shipwreck-go")).toHaveAccessibleName(
      "Go: start the afternoon with these holes"
    );
    // No iceberg words, and none of the other ships' toggles.
    expect(screen.getByTestId("shipwreck-editor")).not.toHaveTextContent(
      /iceberg|night|six/
    );
    for (const id of [
      "shipwreck-portholes",
      "shipwreck-storm",
      "whatif-to-sea",
      "shipwreck-wave",
      "shipwreck-finisher",
    ])
      expect(screen.queryByTestId(id)).toBeNull();
    // Clear, then one chip: Go goes with it.
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-go")).toBeDisabled();
    fireEvent.click(screen.getByTestId("shipwreck-chip-hold1"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({ ids: ["hold1"] });
  });

  it("counts a ship's own real rooms in the Hawke crash", () => {
    editor(specFor("carpathia", "olympic"), { ids: [] });
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAccessibleName(
      "Like the real afternoon: one compartment open at her back end"
    );
  });

  it("leaves the Titanic's iceberg words as they were", () => {
    editor(titanic, { ids: [] });
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAccessibleName(
      "Like the real night: six compartments open"
    );
  });
});

describe("What if? in ram mode (R12, 2.0 aim)", () => {
  function ramEditor(
    ramAim?: React.ComponentProps<typeof WhatIfEditor>["ramAim"]
  ) {
    const onGo = jest.fn();
    const spec = specFor("titanic", "olympic");
    render(
      <WhatIfEditor
        spec={spec}
        initial={{ ids: ["aft-peak"] }}
        onBack={() => {}}
        onGo={onGo}
        rammer="fitzgerald"
        ramAim={ramAim}
      />
    );
    return { onGo, spec };
  }

  it("aims the Fitzgerald at her middle room, square on at full speed", () => {
    const { onGo, spec } = ramEditor();
    expect(
      screen.getByText("Aim the Fitzgerald at her side. Will they float?")
    ).toBeInTheDocument();
    const mid = defaultRamCompartmentId(spec);
    const aim = screen.getByTestId("shipwreck-ram-aim");
    expect(aim).toHaveAttribute("data-hit", mid);
    expect(aim).toHaveAttribute("data-angle", "90");
    // The aim picture replaces the side profile and the room chips.
    expect(screen.queryByTestId(`shipwreck-chip-${mid}`)).toBeNull();
    expect(screen.queryByTestId("shipwreck-preset-real")).toBeNull();
    expect(screen.queryByTestId("shipwreck-preset-clear")).toBeNull();
    expect(screen.getByTestId("shipwreck-ram-speed-full")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({
      ids: [mid],
      ramSide: "starboard",
      ramStopped: false,
      ramAngleDeg: 90,
      ramSpeed: "full",
      ramSea: "olympic",
    });
  });

  it("starts from the saved aim and a room asked for", () => {
    const { onGo } = ramEditor({
      angleDeg: 35,
      speed: "slow",
      hitCompartmentId: "br2",
    });
    const aim = screen.getByTestId("shipwreck-ram-aim");
    expect(aim).toHaveAttribute("data-angle", "35");
    expect(aim).toHaveAttribute("data-hit", "br2");
    expect(screen.getByTestId("shipwreck-ram-speed-slow")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith(
      expect.objectContaining({
        ids: ["br2"],
        ramAngleDeg: 35,
        ramSpeed: "slow",
      })
    );
  });

  it("an unknown or side room asked for falls back to her middle one", () => {
    const { spec } = ramEditor({
      angleDeg: 90,
      speed: "full",
      hitCompartmentId: "nope",
    });
    expect(screen.getByTestId("shipwreck-ram-aim")).toHaveAttribute(
      "data-hit",
      defaultRamCompartmentId(spec)
    );
  });

  it("the side, steaming or stopped, the speed and the aim's keys reach Go", () => {
    const { onGo } = ramEditor();
    const port = screen.getByTestId("whatif-ram-side-port");
    expect(port).toHaveAttribute("aria-label", "Her left (port) side");
    expect(port).toHaveTextContent("Left side");
    expect(screen.getByTestId("whatif-ram-side-starboard")).toHaveAttribute(
      "aria-label",
      "Her right (starboard) side"
    );
    fireEvent.click(port);
    expect(screen.getByTestId("shipwreck-ram-aim")).toHaveAttribute(
      "data-side",
      "port"
    );
    // Moving or Stopped (not "Steaming": a word for older readers).
    expect(screen.getByTestId("whatif-ram-steaming")).toHaveTextContent(
      "Moving"
    );
    fireEvent.click(screen.getByTestId("whatif-ram-stopped"));
    expect(screen.getByTestId("whatif-ram-stopped")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    fireEvent.click(screen.getByTestId("shipwreck-ram-speed-half"));
    expect(screen.getByTestId("shipwreck-ram-speed-half")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("shipwreck-ram-speed-full")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    // The arrow's keys: a room toward her stern, turned to 70°.
    fireEvent.keyDown(screen.getByTestId("shipwreck-ram-aim-arrow"), {
      key: "Home",
    });
    const twist = screen.getByTestId("shipwreck-ram-aim-twist");
    for (let i = 0; i < 4; i += 1)
      fireEvent.keyDown(twist, { key: "ArrowLeft" });
    const hit = screen
      .getByTestId("shipwreck-ram-aim")
      .getAttribute("data-hit");
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Hits:"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith({
      ids: [hit],
      ramSide: "port",
      ramStopped: true,
      ramAngleDeg: 70,
      ramSpeed: "half",
      ramSea: "olympic",
    });
  });

  it("picks the sea: a sunny day off Cowes or a foggy night (2.0)", () => {
    const { onGo } = ramEditor();
    const sunny = screen.getByTestId("shipwreck-ram-sea-olympic");
    const foggy = screen.getByTestId("shipwreck-ram-sea-empress");
    expect(sunny).toHaveAttribute("aria-pressed", "true");
    expect(foggy).toHaveAttribute("aria-pressed", "false");
    expect(sunny).toHaveTextContent("Sunny day");
    expect(foggy).toHaveTextContent("Foggy night");
    expect(foggy.getAttribute("aria-label")).toMatch(/St\. Lawrence/);
    expect(screen.getByTestId("shipwreck-go")).toHaveAttribute(
      "aria-label",
      "Go: start the afternoon with the Fitzgerald bumping into her here"
    );
    fireEvent.click(foggy);
    expect(foggy).toHaveAttribute("aria-pressed", "true");
    expect(sunny).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("shipwreck-go")).toHaveAttribute(
      "aria-label",
      "Go: start the night with the Fitzgerald bumping into her here"
    );
    // The Storstad crash's toggles never show in ram mode.
    expect(screen.queryByTestId("whatif-backs-out")).toBeNull();
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenCalledWith(
      expect.objectContaining({ ramSea: "empress" })
    );
  });

  it("starts from the saved sea", () => {
    ramEditor({ angleDeg: 90, speed: "full", sea: "empress" });
    expect(screen.getByTestId("shipwreck-ram-sea-empress")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("HMS Hawke's What if is unchanged", () => {
    editor(olympic, { ids: [] });
    expect(screen.queryByTestId("whatif-ram")).toBeNull();
    expect(screen.getByTestId("shipwreck-preset-real")).toBeInTheDocument();
  });
});

describe("What if? for the fire (the Normandie, spec R17)", () => {
  it("offers the water choices and her sea cocks, the real night first", () => {
    editor(normandie);
    expect(
      screen.getByText(
        "Choose how much water the firefighters pour, and her sea cocks. Will she roll over?"
      )
    ).toBeInTheDocument();
    const water = screen.getByTestId("shipwreck-fire-water");
    expect(
      within(water)
        .getAllByRole("radio")
        .map((b) => b.textContent)
    ).toEqual(["A little water", "The real amount", "A lot of water"]);
    expect(screen.getByTestId("whatif-water-real")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    const cocks = screen.getByRole("switch", { name: /^Open her sea cocks/ });
    expect(cocks).toBe(screen.getByTestId("whatif-sea-cocks"));
    expect(cocks).toHaveAttribute("aria-checked", "false");
    expect(cocks).toHaveTextContent("Open her sea cocks");
    expect(
      screen.getByText(
        "Her designer wanted to open valves low in her hull, so the river would fill her bottom and set her down upright on the river bottom."
      )
    ).toBeInTheDocument();
    // No compartments to tap and no Clear: her What if is the water.
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByTestId("shipwreck-preset-clear")).toBeNull();
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "The real amount"
    );
  });

  it("goes with the chosen water and sea cocks; Like the real night puts them back", () => {
    const onGo = editor(normandie);
    fireEvent.click(screen.getByTestId("whatif-water-little"));
    fireEvent.click(screen.getByTestId("whatif-sea-cocks"));
    expect(screen.getByTestId("whatif-sea-cocks")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "A little water · sea cocks open"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: [],
      fireWater: "little",
      seaCocks: true,
    });
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    expect(screen.getByTestId("whatif-water-real")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("whatif-sea-cocks")).toHaveAttribute(
      "aria-checked",
      "false"
    );
  });

  it("remembers her last choice", () => {
    editor(normandie, { ids: [], fireWater: "lot", seaCocks: true });
    expect(screen.getByTestId("whatif-water-lot")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("whatif-sea-cocks")).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });

  it("offers the same choices for another ship playing the fire", () => {
    const onGo = editor(specFor("titanic", "normandie"));
    expect(screen.getByTestId("whatif-fire")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("whatif-water-lot"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo).toHaveBeenLastCalledWith({
      ids: [],
      fireWater: "lot",
      seaCocks: false,
    });
  });

  it("leaves the other ships' editors without the fire's choices", () => {
    editor(titanic);
    expect(screen.queryByTestId("whatif-fire")).toBeNull();
  });
});

describe("What if? for an air raid (the Arizona, 1.37)", () => {
  it("starts on the real spot and can clear it so the big bomb misses", () => {
    const onGo = editor(arizona, { ids: realWhatIfIds(arizona) });
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      /^Big bomb: /
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "The big bomb misses"
    );
    const go = screen.getByTestId("shipwreck-go");
    expect(go).toBeEnabled();
    fireEvent.click(go);
    expect(onGo).toHaveBeenCalledWith(expect.objectContaining({ ids: [] }));
    cleanup();
  });
});

describe("What if? for the Storstad crash (the Empress, spec R10)", () => {
  it("offers the Storstad's bow chips from the real night, and three toggles", () => {
    editor(empress);
    expect(
      screen.getByText("Tap where the Storstad's bow hits. Will she float?")
    ).toBeInTheDocument();
    const group = screen.getByRole("group", {
      name: "Where the Storstad's bow hits",
    });
    // Main rooms only: her side bunkers open with their room's chip.
    expect(screen.queryByTestId("shipwreck-chip-br1-stbd")).toBeNull();
    expect(
      within(group).getByTestId("shipwreck-chip-br1")
    ).toHaveAccessibleName("Front boiler room: the Storstad's bow hits here");
    expect(
      within(group).getByTestId("shipwreck-chip-br2")
    ).toHaveAccessibleName("Back boiler room: the Storstad's bow hits here");
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 holes"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAccessibleName(
      "Like the real night: two compartments open, portholes open, doors open, Storstad backs out"
    );
    for (const [id, text] of [
      ["whatif-portholes", "Portholes open"],
      ["whatif-doors", "Doors open"],
      ["whatif-backs-out", "Storstad backs out"],
    ] as const) {
      expect(screen.getByTestId(id)).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId(id)).toHaveTextContent(text);
    }
    expect(screen.getByTestId("shipwreck-editor")).not.toHaveTextContent(
      /HMS Hawke|afternoon|iceberg/
    );
  });

  it("goes with the toggles off; Like the real night puts them back", () => {
    const onGo = editor(empress);
    fireEvent.click(screen.getByTestId("whatif-backs-out"));
    expect(screen.getByTestId("whatif-backs-out")).toHaveTextContent(
      "Storstad stays in"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("whatif-portholes"));
    fireEvent.click(screen.getByTestId("whatif-doors"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    const choice = onGo.mock.calls[0][0] as ShipWhatIf;
    expect(choice).toMatchObject({
      portholesOpen: false,
      doorsClosed: true,
      bowStays: true,
    });
    // The gash's rooms, the side bunkers with them.
    expect([...choice.ids].sort()).toEqual(
      ["br1", "br1-stbd", "br2", "br2-stbd"].sort()
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    for (const id of ["whatif-portholes", "whatif-doors", "whatif-backs-out"])
      expect(screen.getByTestId(id)).toHaveAttribute("aria-pressed", "true");
  });

  it("opens a chip with its side bunker, and remembers the bow kept in", () => {
    const onGo = editor(empress, { ids: ["engine"], bowStays: true });
    expect(screen.getByTestId("whatif-backs-out")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-clear"));
    fireEvent.click(screen.getByTestId("shipwreck-chip-br1"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "1 hole"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    const choice = onGo.mock.calls[0][0] as ShipWhatIf;
    expect([...choice.ids].sort()).toEqual(["br1", "br1-stbd"]);
    expect(choice.bowStays).toBe(true);
  });

  it("asks what if the Empress's bow stayed in, for the Storstad struck instead", () => {
    editor(specFor("storstad", "empress"));
    expect(
      screen.getByText(
        "Tap where the Empress of Ireland's bow hits. Will she float?"
      )
    ).toBeInTheDocument();
    expect(screen.getByTestId("whatif-backs-out")).toHaveTextContent(
      "Empress of Ireland backs out"
    );
    expect(
      screen.getByText(
        "What if the Empress of Ireland's bow stayed in the hole, like a plug?"
      )
    ).toBeInTheDocument();
  });
});

describe("What if? for the Andrea Doria (her R9)", () => {
  it("offers the Stockholm's bow chips from the real night, and three toggles", () => {
    editor(doria);
    expect(
      screen.getByText("Tap where the Stockholm's bow hits. Will she float?")
    ).toBeInTheDocument();
    const group = screen.getByRole("group", {
      name: "Where the Stockholm's bow hits",
    });
    // Her right tanks broke, the passage between them stayed dry: the
    // tanks' chip is hit.
    expect(
      within(group).getByTestId("shipwreck-chip-deep")
    ).toHaveAccessibleName("Fuel tanks: the Stockholm's bow hits here");
    expect(
      within(group).getByTestId("shipwreck-chip-generator")
    ).toHaveAccessibleName("Generator room: the Stockholm's bow hits here");
    expect(screen.queryByTestId("shipwreck-chip-deep-stbd")).toBeNull();
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "2 holes"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAccessibleName(
      "Like the real night: two compartments open, they turn the wrong way, tanks empty, Stockholm backs out"
    );
    for (const [id, text] of [
      ["whatif-steering", "They turn the wrong way"],
      ["whatif-tanks", "Tanks empty"],
      ["whatif-backs-out", "Stockholm backs out"],
    ] as const) {
      expect(screen.getByTestId(id)).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId(id)).toHaveTextContent(text);
    }
    expect(screen.getByTestId("shipwreck-editor")).not.toHaveTextContent(
      /river|Storstad|Hawke/
    );
  });

  it("taps the tanks' chip off and on as the real night broke them", () => {
    const onGo = editor(doria);
    fireEvent.click(screen.getByTestId("shipwreck-chip-deep"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "1 hole"
    );
    fireEvent.click(screen.getByTestId("shipwreck-chip-deep"));
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    const choice = onGo.mock.calls[0][0] as ShipWhatIf;
    expect([...choice.ids].sort()).toEqual(["deep-stbd", "generator"]);
    expect(choice).toMatchObject({ steeringWorks: false, tanksFull: false });
  });

  it("passes the right way: nothing to choose, and Go goes", () => {
    const onGo = editor(doria);
    fireEvent.click(screen.getByTestId("whatif-steering"));
    expect(screen.getByTestId("whatif-steering")).toHaveTextContent(
      "They pass the right way"
    );
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "They pass the right way"
    );
    expect(screen.getByTestId("whatif-tanks")).toBeDisabled();
    expect(screen.getByTestId("whatif-backs-out")).toBeDisabled();
    expect(screen.getByTestId("shipwreck-chip-deep")).toBeDisabled();
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo.mock.calls[0][0]).toMatchObject({ steeringWorks: true });
  });

  it("fills her tanks with sea water, remembers it, and the real night empties them", () => {
    const onGo = editor(doria, { ids: ["generator"], tanksFull: true });
    expect(screen.getByTestId("whatif-tanks")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.getByTestId("whatif-tanks")).toHaveTextContent(
      "Tanks filled with sea water"
    );
    fireEvent.click(screen.getByTestId("shipwreck-go"));
    expect(onGo.mock.calls[0][0]).toMatchObject({
      ids: ["generator"],
      tanksFull: true,
    });
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    expect(screen.getByTestId("whatif-tanks")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("asks a ship in her story how they turn, not about the Doria's tanks", () => {
    editor(specFor("titanic", "doria"));
    expect(screen.getByTestId("whatif-steering")).toBeInTheDocument();
    expect(screen.queryByTestId("whatif-tanks")).toBeNull();
  });
});

describe("What if? for the $1 Yacht (her R7)", () => {
  const go = () => fireEvent.click(screen.getByTestId("shipwreck-go"));
  const chip = (id: string) => screen.getByTestId(`shipwreck-chip-${id}`);

  it("asks where she leaks in three big plain words", () => {
    const onGo = editor(winterhaven);
    const group = screen.getByRole("group", { name: "Where she leaks" });
    expect(
      within(group)
        .getAllByRole("checkbox")
        .map((c) => c.textContent)
    ).toEqual(["BackLeaking!", "MiddleDry", "FrontDry"]);
    fireEvent.click(chip("stern"));
    fireEvent.click(chip("bow"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Leaking at the front"
    );
    go();
    expect(onGo).toHaveBeenLastCalledWith(
      expect.objectContaining({ ids: ["bow"], leaksPlugged: false })
    );
  });

  it("plugs every leak, and the real morning lets them all leak again", () => {
    const onGo = editor(winterhaven);
    fireEvent.click(screen.getByTestId("whatif-leaks-plug"));
    expect(screen.getByTestId("shipwreck-hole-count")).toHaveTextContent(
      "Every leak plugged"
    );
    // No room still says it leaks.
    expect(chip("stern")).toHaveTextContent("Dry");
    expect(chip("stern")).toHaveAttribute("aria-checked", "false");
    go();
    expect(onGo).toHaveBeenLastCalledWith(
      expect.objectContaining({ leaksPlugged: true })
    );
    fireEvent.click(screen.getByTestId("shipwreck-preset-real"));
    expect(screen.getByTestId("shipwreck-preset-real")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("whatif-leaks-leak")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    go();
    expect(onGo).toHaveBeenLastCalledWith(
      expect.objectContaining({ ids: ["stern"], leaksPlugged: false })
    );
  });

  it("springs a leak where you tap when every one is plugged", () => {
    const onGo = editor(winterhaven, { ids: ["stern"], leaksPlugged: true });
    expect(chip("cabin")).toHaveTextContent("Dry");
    fireEvent.click(chip("cabin"));
    go();
    expect(onGo).toHaveBeenLastCalledWith(
      expect.objectContaining({ ids: ["cabin"], leaksPlugged: false })
    );
  });
});
