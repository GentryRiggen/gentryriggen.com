import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { CARPATHIA_FUNNEL_PAINT } from "@/lib/shipwreck/ships/carpathia";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import Icon from "../Icon";
import TitleScreen from "../TitleScreen";

/** The path an icon draws, to tell which picture a button shows. */
function iconPath(name: "collision" | "iceberg"): string {
  const { container, unmount } = render(<Icon name={name} />);
  const d = container.querySelector("path")!.getAttribute("d")!;
  unmount();
  return d;
}

function title(
  ship:
    | "titanic"
    | "olympic"
    | "lusitania"
    | "fitzgerald"
    | "carpathia"
    | "britannic"
    | "concordia"
    | "poseidon"
) {
  const onShip = jest.fn();
  render(
    <TitleScreen
      ship={ship}
      onShip={onShip}
      onRealNight={() => {}}
      onWhatIf={() => {}}
    />
  );
  return onShip;
}

describe("the ship picker", () => {
  it("lets the player pick the Lusitania", () => {
    const onShip = title("titanic");
    const titanic = screen.getByRole("radio", { name: /Ship: Titanic/ });
    const lusitania = screen.getByRole("radio", { name: /Ship: Lusitania/ });
    expect(titanic).toHaveAttribute("aria-checked", "true");
    expect(lusitania).toHaveAttribute("aria-checked", "false");
    expect(lusitania.getAttribute("aria-label")).toMatch(
      /1915, 240 metres long/
    );
    fireEvent.click(lusitania);
    expect(onShip).toHaveBeenCalledWith("lusitania");
    expect(screen.queryByLabelText("Lusitania: coming soon")).toBeNull();
  });

  it("offers every ship, the Edmund Fitzgerald among them (1.3)", () => {
    const onShip = title("titanic");
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.dataset.testid)).toEqual([
      "shipwreck-ship-titanic",
      "shipwreck-ship-olympic",
      "shipwreck-ship-lusitania",
      "shipwreck-ship-empress",
      "shipwreck-ship-storstad",
      "shipwreck-ship-fitzgerald",
      "shipwreck-ship-carpathia",
      "shipwreck-ship-britannic",
      "shipwreck-ship-concordia",
      "shipwreck-ship-poseidon",
      "shipwreck-ship-triumph",
      "shipwreck-ship-icon",
      "shipwreck-ship-legend",
      "shipwreck-ship-wonder",
      "shipwreck-ship-heritage",
      "shipwreck-ship-asphalt",
      "shipwreck-ship-normandie",
      "shipwreck-ship-arizona",
      "shipwreck-ship-endurance",
      "shipwreck-ship-doria",
      "shipwreck-ship-stockholm",
      "shipwreck-ship-elizabeth",
      "shipwreck-ship-mary",
      "shipwreck-ship-vasa",
      "shipwreck-ship-lexington",
    ]);
    const fitz = screen.getByRole("radio", { name: /Ship: Edmund Fitzgerald/ });
    expect(fitz.getAttribute("aria-label")).toMatch(/1975, 222 metres long/);
    fireEvent.click(fitz);
    expect(onShip).toHaveBeenCalledWith("fitzgerald");
    expect(
      screen.queryByLabelText("Edmund Fitzgerald: coming soon")
    ).toBeNull();
  });

  it("offers the Britannic for real, and nothing is still to come (1.4)", () => {
    const onShip = title("titanic");
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.dataset.testid)).toEqual([
      "shipwreck-ship-titanic",
      "shipwreck-ship-olympic",
      "shipwreck-ship-lusitania",
      "shipwreck-ship-empress",
      "shipwreck-ship-storstad",
      "shipwreck-ship-fitzgerald",
      "shipwreck-ship-carpathia",
      "shipwreck-ship-britannic",
      "shipwreck-ship-concordia",
      "shipwreck-ship-poseidon",
      "shipwreck-ship-triumph",
      "shipwreck-ship-icon",
      "shipwreck-ship-legend",
      "shipwreck-ship-wonder",
      "shipwreck-ship-heritage",
      "shipwreck-ship-asphalt",
      "shipwreck-ship-normandie",
      "shipwreck-ship-arizona",
      "shipwreck-ship-endurance",
      "shipwreck-ship-doria",
      "shipwreck-ship-stockholm",
      "shipwreck-ship-elizabeth",
      "shipwreck-ship-mary",
      "shipwreck-ship-vasa",
      "shipwreck-ship-lexington",
    ]);
    const brit = screen.getByRole("radio", { name: /Ship: Britannic/ });
    expect(brit).toHaveAccessibleName("Ship: Britannic, 1916, 269 metres long");
    expect(brit.getAttribute("aria-label")).toMatch(/1916, 269 metres long/);
    fireEvent.click(brit);
    expect(onShip).toHaveBeenCalledWith("britannic");
    expect(screen.queryByText("Coming soon")).toBeNull();
    expect(screen.queryByLabelText(/coming soon/)).toBeNull();
  });

  it("words the Britannic's morning, her mine, and tells the grown-ups", () => {
    title("britannic");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Britannic in 1916, a hospital ship in the First World War. A mine sank her in 55 minutes, and 30 people died. This game shows only the ship."
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real morning"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose where mines hit, and her portholes, doors and engines"
    );
  });

  it("words the Fitzgerald's storm and tells the grown-ups", () => {
    title("fitzgerald");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Edmund Fitzgerald, an ore carrier on Lake Superior. She sank in a storm on 10 November 1975, and all 29 of her crew died. This game shows only the ship."
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real storm"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose what lets the lake in, and the storm"
    );
  });

  it("words the Lusitania's afternoon and tells the grown-ups", () => {
    title("lusitania");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Lusitania in 1915. A torpedo sank her in 18 minutes during the First World War, and more than 1,190 people died. This game shows only the ship. You can walk her open decks."
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real afternoon"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose where torpedoes hit"
    );
  });

  it("offers the Carpathia after the Fitzgerald, with a picture of her, and her morning", () => {
    const onShip = title("carpathia");
    const card = screen.getByRole("radio", { name: /Ship: Carpathia, 1918/ });
    expect(card).toHaveAttribute("aria-checked", "true");
    expect(card.getAttribute("aria-label")).toMatch(/1918, 170 metres long/);
    // Her picture: one funnel, in her 1918 grey.
    const pic = screen.getByTestId("shipwreck-ship-picture-carpathia");
    const funnels = pic.querySelectorAll("[data-funnel]");
    expect(funnels).toHaveLength(1);
    // Her 1918 funnel: dark battle grey.
    expect(funnels[0]).toHaveAttribute(
      "fill",
      `#${CARPATHIA_FUNNEL_PAINT.funnel.toString(16).padStart(6, "0")}`
    );
    expect(
      screen
        .getByTestId("shipwreck-ship-picture-titanic")
        .querySelectorAll("[data-funnel]")
    ).toHaveLength(4);
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Carpathia, the ship that rescued the Titanic's survivors in 1912."
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real morning"
    );
    fireEvent.click(screen.getByRole("radio", { name: /Ship: Lusitania/ }));
    expect(onShip).toHaveBeenCalledWith("lusitania");
    // Nothing is still to come: the Britannic is offered too.
    expect(screen.queryAllByText("Coming soon")).toHaveLength(0);
  });
});

describe("the Costa Concordia's card (1.9)", () => {
  it("is the sixth card, with her picture, her night and the grown-ups' line", () => {
    const onShip = title("concordia");
    const card = screen.getByRole("radio", { name: /Ship: Costa Concordia/ });
    expect(card).toHaveAttribute("aria-checked", "true");
    expect(card.getAttribute("aria-label")).toMatch(/2012, 290 metres long/);
    expect(
      screen.getByTestId("shipwreck-ship-picture-concordia")
    ).toBeInTheDocument();
    // One yellow funnel, her Costa colours.
    const funnels = screen
      .getByTestId("shipwreck-ship-picture-concordia")
      .querySelectorAll("[data-funnel]");
    expect(funnels).toHaveLength(1);
    expect(funnels[0]).toHaveAttribute("fill", "#f2c230");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /^This is the Costa Concordia, a cruise ship, in January 2012\./
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real night"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose where the rocks open the hull, and which way the wind blows"
    );
    fireEvent.click(screen.getByRole("radio", { name: /Ship: Titanic/ }));
    expect(onShip).toHaveBeenCalledWith("titanic");
  });
});

describe("the Poseidon's card (1.11)", () => {
  it("is the seventh, with a made-up mark and no year", () => {
    const onShip = title("titanic");
    const card = screen.getByRole("radio", { name: /Ship: Poseidon/ });
    expect(card).toHaveAccessibleName(
      "Ship: Poseidon, a made-up ship from a film, 305 metres long"
    );
    expect(card).toHaveTextContent("Poseidon");
    expect(card).not.toHaveTextContent(/2006/);
    expect(
      within(card).getByRole("img", { name: "A made-up ship from a film" })
    ).toBeInTheDocument();
    // Her side picture: one tall funnel, her hull, her boxes.
    expect(
      screen.getByTestId("shipwreck-ship-picture-poseidon")
    ).toBeInTheDocument();
    // No other card has the mark (the Icon's, the Legend's and the
    // Wonder's are their Sailing today badges).
    expect(
      screen.getAllByRole("img", { name: "A made-up ship from a film" })
    ).toHaveLength(1);
    expect(screen.getAllByRole("img")).toHaveLength(4);
    fireEvent.click(card);
    expect(onShip).toHaveBeenCalledWith("poseidon");
  });

  it("says what the What if is about, with a wave", () => {
    title("poseidon");
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose what the wave smashes, and how big the wave is"
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The big wave"
    );
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /^The Poseidon is not a real ship/
    );
    const icon = screen
      .getByTestId("shipwreck-what-if")
      .querySelector("svg path")!;
    expect(icon.getAttribute("d")).toMatch(/^M2 20c3\.5/);
  });
});

describe("the wreck picker (any ship in any wreck)", () => {
  it("shows a picture card for every wreck, her own starred", () => {
    const onWreck = jest.fn();
    render(
      <TitleScreen
        ship="lusitania"
        onShip={() => {}}
        wreck="lusitania"
        onWreck={onWreck}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    // The cards open from the wreck button (1.24), which shows hers.
    expect(screen.queryByTestId("shipwreck-wrecks")).toBeNull();
    const button = screen.getByTestId("shipwreck-wreck-button");
    expect(button.getAttribute("data-wreck")).toBe("lusitania");
    fireEvent.click(button);
    const group = screen.getByRole("radiogroup", {
      name: /Choose what happens to the Lusitania/,
    });
    expect(within(group).getAllByRole("radio")).toHaveLength(19);
    expect(screen.getByTestId("shipwreck-wreck-real-lusitania")).toBeTruthy();
    expect(screen.queryByTestId("shipwreck-wreck-real-titanic")).toBeNull();
    expect(
      screen
        .getByTestId("shipwreck-wreck-lusitania")
        .getAttribute("aria-checked")
    ).toBe("true");
    fireEvent.click(screen.getByTestId("shipwreck-wreck-fitzgerald"));
    expect(onWreck).toHaveBeenCalledWith("fitzgerald");
    // Choosing one closes the cards.
    expect(screen.queryByTestId("shipwreck-wrecks")).toBeNull();
  });

  it("plays another ship's wreck with a Play button", () => {
    render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        wreck="fitzgerald"
        onWreck={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    const play = screen.getByTestId("shipwreck-real-night");
    expect(play.textContent).toBe("Play");
    expect(play.getAttribute("aria-label")).toMatch(
      /Titanic meets a snow storm on Lake Superior/
    );
    expect(screen.getByTestId("shipwreck-parent-line").textContent).toMatch(
      /Here the Titanic takes her place/
    );
  });
});

describe("how another ship sinks (1.29)", () => {
  function crossover(likeStory: boolean) {
    const onLikeStory = jest.fn();
    const onWreck = jest.fn();
    render(
      <TitleScreen
        ship="poseidon"
        onShip={() => {}}
        wreck="titanic"
        onWreck={onWreck}
        likeStory={likeStory}
        onLikeStory={onLikeStory}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    return { onLikeStory, onWreck };
  }

  it("offers Like the Titanic or Surprise in the wreck tray", () => {
    const { onLikeStory } = crossover(true);
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    const like = screen.getByTestId("shipwreck-sink-like");
    const surprise = screen.getByTestId("shipwreck-sink-surprise");
    expect(like).toHaveTextContent("Like the Titanic");
    expect(like).toHaveAttribute("aria-checked", "true");
    expect(surprise).toHaveAttribute("aria-checked", "false");
    expect(screen.getByTestId("shipwreck-sink-help")).toHaveTextContent(
      "She breaks in two, just like the Titanic."
    );
    fireEvent.click(surprise);
    expect(onLikeStory).toHaveBeenCalledWith(false);
    // Choosing closes the tray.
    expect(screen.queryByTestId("shipwreck-sink-choice")).toBeNull();
  });

  it("keeps the tray open on another ship's wreck so the choice shows", () => {
    const { onWreck } = crossover(true);
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    fireEvent.click(screen.getByTestId("shipwreck-wreck-lusitania"));
    expect(onWreck).toHaveBeenCalledWith("lusitania");
    expect(screen.getByTestId("shipwreck-wreck-tray")).toBeInTheDocument();
  });

  it("says so in the grown-ups' line and marks a surprise on the button", () => {
    crossover(false);
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "the game's physics, not history"
    );
    expect(screen.getByTestId("shipwreck-wreck-button")).toHaveAttribute(
      "data-like-story",
      "false"
    );
  });

  it("her own wreck has no choice", () => {
    title("titanic");
    expect(screen.queryByTestId("shipwreck-sink-choice")).toBeNull();
  });
});

describe("the way into the line-up", () => {
  it("is one small button in the top band that opens it", () => {
    const onLineUp = jest.fn();
    render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
        onLineUp={onLineUp}
      />
    );
    const open = screen.getByRole("button", {
      name: "Line them up: every ship at her real size",
    });
    expect(open).toHaveTextContent("Line up");
    fireEvent.click(open);
    expect(onLineUp).toHaveBeenCalledTimes(1);
  });

  it("is not there when nothing opens it", () => {
    title("titanic");
    expect(screen.queryByTestId("shipwreck-lineup-open")).toBeNull();
  });
});

describe("the Olympic (spec R13, R21)", () => {
  it("has her chip straight after the Titanic's, with her year and length", () => {
    const onShip = title("titanic");
    const ids = screen.getAllByRole("radio").map((r) => r.dataset.testid);
    expect(ids.indexOf("shipwreck-ship-olympic")).toBe(
      ids.indexOf("shipwreck-ship-titanic") + 1
    );
    const chip = screen.getByTestId("shipwreck-ship-olympic");
    expect(chip).toHaveTextContent("Olympic");
    expect(chip).toHaveAccessibleName("Ship: Olympic, 1911, 269 metres long");
    fireEvent.click(chip);
    expect(onShip).toHaveBeenCalledWith("olympic");
  });

  it("words her afternoon, a What if with HMS Hawke's bow, and tells the grown-ups", () => {
    const collision = iconPath("collision");
    title("olympic");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Olympic, the Titanic's older sister, in 1911. The navy cruiser HMS Hawke crashed into her near Southampton; nobody was hurt, and she was mended. This game shows only the ship. You can walk her open decks and some of her rooms."
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real afternoon"
    );
    const whatIf = screen.getByTestId("shipwreck-what-if");
    expect(whatIf).toHaveAccessibleName(
      "What if? Choose where HMS Hawke's bow hits"
    );
    expect(whatIf.querySelector("path")!.getAttribute("d")).toBe(collision);
    expect(collision).not.toBe(iconPath("iceberg"));
  });

  it("stars the Hawke crash in her wreck picker, as her real story", () => {
    const collision = iconPath("collision");
    render(
      <TitleScreen
        ship="olympic"
        onShip={() => {}}
        wreck="olympic"
        onWreck={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    const button = screen.getByTestId("shipwreck-wreck-button");
    expect(button).toHaveAttribute("data-wreck", "olympic");
    expect(button).toHaveAccessibleName(
      "What happens: her real story, the navy ship HMS Hawke near Cowes, in the afternoon. Tap to choose another"
    );
    fireEvent.click(button);
    const card = screen.getByTestId("shipwreck-wreck-olympic");
    expect(card).toHaveAttribute("aria-checked", "true");
    expect(card).toHaveTextContent("HMS Hawke");
    expect(card.querySelector("path")!.getAttribute("d")).toBe(collision);
    expect(
      screen.getByTestId("shipwreck-wreck-real-olympic")
    ).toHaveAccessibleName("Her real story");
    expect(screen.queryByTestId("shipwreck-wreck-real-titanic")).toBeNull();
  });

  it("lets another ship pick the Hawke crash, and she stays afloat like the Olympic", () => {
    const onWreck = jest.fn();
    const { rerender } = render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        wreck="titanic"
        onWreck={onWreck}
        likeStory
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    const card = screen.getByTestId("shipwreck-wreck-olympic");
    expect(card).toHaveAccessibleName(
      "What happens: the Olympic's story, the navy ship HMS Hawke near Cowes, in the afternoon"
    );
    fireEvent.click(card);
    expect(onWreck).toHaveBeenCalledWith("olympic");
    rerender(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        wreck="olympic"
        onWreck={onWreck}
        likeStory
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveAccessibleName(
      "Play: the Titanic meets the navy ship HMS Hawke near Cowes, in the afternoon, and stays afloat like the Olympic"
    );
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "Here the Titanic takes her place: she settles and stays afloat just as the Olympic did."
    );
    expect(screen.getByTestId("shipwreck-parent-line")).not.toHaveTextContent(
      /goes down|walk/
    );
    // Her What if is HMS Hawke's too.
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose where HMS Hawke's bow hits"
    );
    // The tray stays open on another ship's wreck, on how it goes.
    expect(
      screen.getByRole("radiogroup", { name: "What happens to her?" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-sink-help")).toHaveTextContent(
      "She stays afloat, just like the Olympic."
    );
  });
});

describe("who bumps into her (ram mode, R1–R3)", () => {
  function hawkeCrash(ship: ShipId, rammer: RammerKind = "hawke") {
    const onRammer = jest.fn();
    render(
      <TitleScreen
        ship={ship}
        onShip={() => {}}
        wreck="olympic"
        onWreck={() => {}}
        likeStory
        onLikeStory={() => {}}
        rammer={rammer}
        onRammer={onRammer}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    return onRammer;
  }

  it("the HMS Hawke card is the story alone: no row of ships", () => {
    hawkeCrash("titanic");
    expect(screen.queryByTestId("shipwreck-rammers")).toBeNull();
    expect(screen.getByTestId("shipwreck-wreck-olympic")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-wreck-crash")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    // HMS Hawke keeps the story's Just like / Surprise choice.
    expect(screen.getByTestId("shipwreck-sink-choice")).toBeInTheDocument();
  });

  it("a ship crash offers HMS Hawke first, then every ship", () => {
    hawkeCrash("titanic", "fitzgerald");
    expect(screen.getByTestId("shipwreck-wreck-crash")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-wreck-olympic")).toHaveAttribute(
      "aria-checked",
      "false"
    );
    const group = screen.getByRole("radiogroup", {
      name: "Who bumps into her?",
    });
    const radios = within(group).getAllByRole("radio");
    expect(radios).toHaveLength(26);
    expect(radios[0]).toHaveAttribute("data-testid", "shipwreck-rammer-hawke");
    expect(screen.getByTestId("shipwreck-hawke-picture")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-rammer-fitzgerald")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    // Ram mode is physics: no Just like / Surprise.
    expect(screen.queryByTestId("shipwreck-sink-choice")).toBeNull();
  });

  it("greys her own ship: she can't bump into herself", () => {
    const onRammer = hawkeCrash("titanic", "fitzgerald");
    const self = screen.getByTestId("shipwreck-rammer-titanic");
    expect(self).toBeDisabled();
    expect(self).toHaveAttribute(
      "aria-label",
      expect.stringMatching(/can't bump into herself/)
    );
    expect(self).toHaveTextContent("She can't bump into herself!");
    fireEvent.click(self);
    expect(onRammer).not.toHaveBeenCalled();
  });

  it("marks the Poseidon as a made-up ship from a film", () => {
    hawkeCrash("titanic", "fitzgerald");
    const p = screen.getByTestId("shipwreck-rammer-poseidon");
    expect(p).toHaveAttribute(
      "aria-label",
      "The Poseidon, a made-up ship from a film, bumps into her"
    );
    expect(
      screen.getByTestId("shipwreck-rammer-made-up-poseidon")
    ).toBeInTheDocument();
  });

  it("choosing a ship calls back and closes the tray", () => {
    const onRammer = hawkeCrash("titanic", "fitzgerald");
    fireEvent.click(screen.getByTestId("shipwreck-rammer-lusitania"));
    expect(onRammer).toHaveBeenCalledWith("lusitania");
    expect(screen.queryByTestId("shipwreck-wreck-tray")).toBeNull();
  });

  it("is one tab stop, and the arrow keys choose past her own ship", () => {
    const onRammer = hawkeCrash("fitzgerald", "storstad");
    const group = screen.getByRole("radiogroup", {
      name: "Who bumps into her?",
    });
    const tabbable = within(group)
      .getAllByRole("radio")
      .filter((b) => b.getAttribute("tabindex") === "0");
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toHaveAttribute(
      "data-testid",
      "shipwreck-rammer-storstad"
    );
    // Right from the Storstad skips the Fitzgerald (her own, greyed).
    fireEvent.keyDown(tabbable[0], { key: "ArrowRight" });
    expect(onRammer).toHaveBeenLastCalledWith("carpathia");
    expect(screen.getByTestId("shipwreck-rammer-carpathia")).toHaveFocus();
    // The tray stays open for the next key.
    expect(screen.getByTestId("shipwreck-rammers")).toBeInTheDocument();
    fireEvent.keyDown(tabbable[0], { key: "ArrowLeft" });
    expect(onRammer).toHaveBeenLastCalledWith("empress");
    fireEvent.keyDown(tabbable[0], { key: "Home" });
    expect(onRammer).toHaveBeenLastCalledWith("hawke");
    fireEvent.keyDown(tabbable[0], { key: "End" });
    expect(onRammer).toHaveBeenLastCalledWith("lexington");
  });

  it("hides Just like / Surprise in ram mode and says it is physics", () => {
    hawkeCrash("lusitania", "fitzgerald");
    expect(screen.queryByTestId("shipwreck-sink-choice")).toBeNull();
    expect(screen.getByTestId("shipwreck-rammer-fitzgerald")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-rammer-help")).toHaveTextContent(
      "The Fitzgerald bumps into her. The game's physics decides what happens!"
    );
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "Here the Edmund Fitzgerald bumps into the Lusitania instead of HMS Hawke"
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveAttribute(
      "aria-label",
      "Play: the Edmund Fitzgerald bumps into the Lusitania near Cowes, in the afternoon"
    );
  });

  it("the Olympic herself can be bumped by another ship", () => {
    hawkeCrash("olympic", "poseidon");
    expect(screen.getByTestId("shipwreck-rammer-olympic")).toBeDisabled();
    expect(screen.getByTestId("shipwreck-rammer-help")).toHaveTextContent(
      "The Poseidon is a made-up ship from a film."
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "Play"
    );
  });

  it("only shows for the Hawke crash, and keeps the title clean", () => {
    render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        wreck="lusitania"
        onWreck={() => {}}
        rammer="fitzgerald"
        onRammer={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    expect(screen.queryByTestId("shipwreck-rammers")).toBeNull();
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    expect(screen.queryByTestId("shipwreck-rammers")).toBeNull();
  });
});

describe("the Ship crash card (1.34.1)", () => {
  function tray(
    ship: ShipId,
    wreck: WreckId,
    rammer: RammerKind = "hawke",
    rammedOnce = false
  ) {
    const onRammer = jest.fn();
    const onWreck = jest.fn();
    render(
      <TitleScreen
        ship={ship}
        onShip={() => {}}
        wreck={wreck}
        onWreck={onWreck}
        likeStory
        onLikeStory={() => {}}
        rammer={rammer}
        onRammer={onRammer}
        rammedOnce={rammedOnce}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    return { onRammer, onWreck };
  }

  it("is in the tray for every wreck, with New! until one is played", () => {
    tray("titanic", "titanic");
    expect(screen.getByTestId("shipwreck-wreck-crash")).toHaveTextContent(
      "Ship crash!"
    );
    expect(screen.getByTestId("shipwreck-wreck-crash-new")).toBeInTheDocument();
  });

  it("drops New! once a ship crash has been played", () => {
    tray("titanic", "titanic", "hawke", true);
    expect(screen.queryByTestId("shipwreck-wreck-crash-new")).toBeNull();
  });

  it("picks the Hawke crash's waters and the Fitzgerald, and stays open", () => {
    const { onRammer, onWreck } = tray("titanic", "titanic");
    fireEvent.click(screen.getByTestId("shipwreck-wreck-crash"));
    expect(onWreck).toHaveBeenCalledWith("olympic");
    expect(onRammer).toHaveBeenCalledWith("fitzgerald");
    expect(screen.getByTestId("shipwreck-wreck-tray")).toBeInTheDocument();
  });

  it("the Fitzgerald gets the Titanic bumping into her", () => {
    const { onRammer } = tray("fitzgerald", "fitzgerald");
    fireEvent.click(screen.getByTestId("shipwreck-wreck-crash"));
    expect(onRammer).toHaveBeenCalledWith("titanic");
  });

  it("the HMS Hawke card in a ship crash goes back to the story", () => {
    const { onRammer, onWreck } = tray("titanic", "olympic", "fitzgerald");
    fireEvent.click(screen.getByTestId("shipwreck-wreck-olympic"));
    expect(onRammer).toHaveBeenCalledWith("hawke");
    expect(onWreck).toHaveBeenCalledWith("olympic");
  });
});

describe("the Icon of the Seas (spec R5, R6)", () => {
  function icon(likeStory = true) {
    render(
      <TitleScreen
        ship="icon"
        onShip={() => {}}
        wreck="titanic"
        onWreck={() => {}}
        likeStory={likeStory}
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
  }

  it("wears a Sailing today badge on her chip, and no made-up mark", () => {
    icon();
    const chip = screen.getByTestId("shipwreck-ship-icon");
    expect(chip).toHaveAttribute(
      "aria-label",
      "Ship: Icon of the Seas, 2024, 365 metres long, sailing today"
    );
    const badge = within(chip).getByTestId("shipwreck-sailing-today-icon");
    expect(badge).toHaveAttribute("role", "img");
    expect(badge).toHaveAttribute("aria-label", "A real ship, sailing today");
    expect(screen.queryByTestId("shipwreck-made-up-icon")).toBeNull();
    // Only she has one.
    expect(screen.queryByTestId("shipwreck-sailing-today-titanic")).toBeNull();
  });

  it("tells the grown-ups she has never sunk, whichever wreck she plays", () => {
    icon();
    const line = screen.getByTestId("shipwreck-parent-line");
    expect(line).toHaveTextContent("never sunk");
    expect(line).not.toHaveTextContent("takes her place");
    cleanup();
    icon(false);
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "never sunk"
    );
  });

  it("opens on the Titanic's iceberg with Play, and no star anywhere", () => {
    icon();
    const button = screen.getByTestId("shipwreck-wreck-button");
    expect(button).toHaveAttribute("data-wreck", "titanic");
    expect(button).toHaveAttribute("data-like-story", "true");
    expect(button.getAttribute("aria-label")).not.toMatch(/her real/);
    expect(button).not.toHaveTextContent("★");
    const play = screen.getByTestId("shipwreck-real-night");
    expect(play).toHaveTextContent("Play");
    expect(play.getAttribute("aria-label")).toMatch(
      /Icon of the Seas meets an iceberg/
    );
    fireEvent.click(button);
    const group = screen.getByRole("radiogroup", {
      name: /Choose what happens to the Icon of the Seas/,
    });
    expect(within(group).getAllByRole("radio")).toHaveLength(19);
    expect(screen.queryByTestId("shipwreck-wreck-icon")).toBeNull();
    expect(
      document.querySelector('[data-testid^="shipwreck-wreck-real-"]')
    ).toBeNull();
    for (const r of within(group).getAllByRole("radio"))
      expect(r.getAttribute("aria-label")).not.toMatch(/her real/);
    // Like the Titanic or Surprise, as for any ship in another's wreck.
    expect(screen.getByTestId("shipwreck-sink-like")).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });
});

describe("the Legend of the Seas (spec R2, R9)", () => {
  function legend() {
    render(
      <TitleScreen
        ship="legend"
        onShip={() => {}}
        wreck="poseidon"
        onWreck={() => {}}
        likeStory
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
  }

  it("wears a Sailing today badge on her chip, as her sister does", () => {
    legend();
    const chip = screen.getByTestId("shipwreck-ship-legend");
    expect(chip).toHaveAttribute(
      "aria-label",
      "Ship: Legend of the Seas, 2026, 365 metres long, sailing today"
    );
    expect(chip).toHaveTextContent("Legend");
    expect(
      within(chip).getByTestId("shipwreck-sailing-today-legend")
    ).toHaveAttribute("aria-label", "A real ship, sailing today");
    expect(screen.queryByTestId("shipwreck-made-up-legend")).toBeNull();
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /Legend of the Seas is the Icon's sister, a real cruise ship sailing today.*never sunk/
    );
  });

  it("opens on the Poseidon's wave, Like the Poseidon, no star", () => {
    legend();
    const button = screen.getByTestId("shipwreck-wreck-button");
    expect(button).toHaveAttribute("data-wreck", "poseidon");
    expect(button).toHaveAttribute("data-like-story", "true");
    expect(button).not.toHaveTextContent("★");
    fireEvent.click(button);
    expect(screen.queryByTestId("shipwreck-wreck-legend")).toBeNull();
    expect(
      document.querySelector('[data-testid^="shipwreck-wreck-real-"]')
    ).toBeNull();
    const like = screen.getByTestId("shipwreck-sink-like");
    expect(like).toHaveAttribute("aria-checked", "true");
    expect(like).toHaveTextContent("Like the Poseidon");
  });
});

describe("the Wonder of the Seas (spec R2, R9)", () => {
  function wonder() {
    render(
      <TitleScreen
        ship="wonder"
        onShip={() => {}}
        wreck="titanic"
        onWreck={() => {}}
        likeStory
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
  }

  it("wears a Sailing today badge on her chip", () => {
    wonder();
    const chip = screen.getByTestId("shipwreck-ship-wonder");
    expect(chip).toHaveAttribute(
      "aria-label",
      "Ship: Wonder of the Seas, 2022, 362 metres long, sailing today"
    );
    expect(chip).toHaveTextContent("Wonder");
    expect(
      within(chip).getByTestId("shipwreck-sailing-today-wonder")
    ).toHaveAttribute("aria-label", "A real ship, sailing today");
    expect(screen.queryByTestId("shipwreck-made-up-wonder")).toBeNull();
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /Wonder of the Seas is a real cruise ship sailing today.*real trees.*never sunk/
    );
  });

  it("opens on the Titanic's iceberg, Like the Titanic, no star", () => {
    wonder();
    const button = screen.getByTestId("shipwreck-wreck-button");
    expect(button).toHaveAttribute("data-wreck", "titanic");
    expect(button).toHaveAttribute("data-like-story", "true");
    expect(button).not.toHaveTextContent("★");
    fireEvent.click(button);
    expect(screen.queryByTestId("shipwreck-wreck-wonder")).toBeNull();
    expect(
      document.querySelector('[data-testid^="shipwreck-wreck-real-"]')
    ).toBeNull();
    const like = screen.getByTestId("shipwreck-sink-like");
    expect(like).toHaveAttribute("aria-checked", "true");
    expect(like).toHaveTextContent("Like the Titanic");
  });
});

describe("the Normandie on the title screen (the fire at Pier 88)", () => {
  it("has her fire card in the wreck picker, her real one, and the fire's What if", () => {
    const onWreck = jest.fn();
    render(
      <TitleScreen
        ship="normandie"
        onShip={() => {}}
        wreck="normandie"
        onWreck={onWreck}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    expect(screen.getByTestId("shipwreck-real-night")).toHaveTextContent(
      "The real fire"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose how much water the firefighters pour, and her sea cocks"
    );
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /one person died and about 285 were hurt/
    );
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    const card = screen.getByTestId("shipwreck-wreck-normandie");
    expect(card).toHaveTextContent("Fire");
    expect(card).toHaveAccessibleName(
      /^What happens: her real wreck, a fire at her pier in New York, into the night/
    );
    expect(screen.getByTestId("shipwreck-wreck-real-normandie")).toBeTruthy();
  });

  it("offers the fire to another ship", () => {
    render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        wreck="titanic"
        onWreck={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("shipwreck-wreck-button"));
    expect(
      screen.getByTestId("shipwreck-wreck-normandie")
    ).toHaveAccessibleName(/^What happens: the Normandie's wreck, /);
  });
});

describe("Watch the movie", () => {
  it("is a big button in the dock that starts the movie", () => {
    const onMovie = jest.fn();
    const onRealNight = jest.fn();
    render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        onRealNight={onRealNight}
        onMovie={onMovie}
        onWhatIf={() => {}}
      />
    );
    const button = screen.getByRole("button", { name: "Watch the movie" });
    expect(button).toHaveAttribute("data-testid", "shipwreck-movie");
    expect(button).toHaveTextContent("Watch the movie");
    expect(button.className).toMatch(/min-h-16/);
    fireEvent.click(button);
    expect(onMovie).toHaveBeenCalledTimes(1);
    expect(onRealNight).not.toHaveBeenCalled();
  });

  it("is not offered without a handler", () => {
    title("titanic");
    expect(screen.queryByTestId("shipwreck-movie")).toBeNull();
  });
});

describe("My photos", () => {
  const show = (photoCount: number | "failed") =>
    render(
      <TitleScreen
        ship="titanic"
        onShip={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
        onPhotos={() => {}}
        photoCount={photoCount}
      />
    );

  it("is hidden with no photos and shows the count with some", () => {
    show(0);
    expect(screen.queryByTestId("shipwreck-photos-open")).toBeNull();
    cleanup();
    show(3);
    expect(screen.getByTestId("shipwreck-photos-open")).toHaveAccessibleName(
      "My photos: 3"
    );
  });

  it("shows in its error state when the album can't be read", () => {
    show("failed");
    const button = screen.getByTestId("shipwreck-photos-open");
    expect(button).toHaveAttribute("data-failed", "true");
    expect(button).toHaveAccessibleName("My photos: can't open them");
  });
});
