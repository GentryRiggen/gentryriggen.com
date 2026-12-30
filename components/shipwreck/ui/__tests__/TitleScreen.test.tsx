import { useState } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import { SHIP_IDS } from "@/lib/shipwreck/ships";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import Icon from "../Icon";
import { shipBeside } from "../ShipPicker";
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
  render(
    <TitleScreen ship={ship} onRealNight={() => {}} onWhatIf={() => {}} />
  );
}

describe("her step's words", () => {
  it("words the Britannic's morning, her mine, and tells the grown-ups", () => {
    title("britannic");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Britannic in 1916, a hospital ship in the First World War. A mine sank her in 55 minutes, and 30 people died. This game shows everybody jumping or sliding into the water and bobbing about in lifejackets. Then a big ship comes and picks up every one of them, which is made up, and nobody is ever shown hurt. Really, people got into her lifeboats; here those row off with just their crews."
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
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
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real storm"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose what lets the lake in, and the storm"
    );
  });

  it("words the Lusitania's afternoon and tells the grown-ups", () => {
    title("lusitania");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Lusitania in 1915. A torpedo sank her in 18 minutes during the First World War, and more than 1,190 people died. This game shows everybody jumping or sliding into the water and bobbing about in lifejackets. Then a big ship comes and picks up every one of them, which is made up, and nobody is ever shown hurt. Really, people got into her lifeboats; here those row off with just their crews. You can walk her open decks."
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real afternoon"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose where torpedoes hit"
    );
  });

  it("words the Carpathia's morning and tells the grown-ups", () => {
    title("carpathia");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Carpathia, the ship that rescued the Titanic's survivors in 1912."
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real morning"
    );
  });
});

describe("the Costa Concordia (1.9)", () => {
  it("words her night, her What if and the grown-ups' line", () => {
    title("concordia");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /^This is the Costa Concordia, a cruise ship, in January 2012\./
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real night"
    );
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose where the rocks open the hull, and which way the wind blows"
    );
  });
});

describe("the Poseidon (1.11)", () => {
  it("says what the What if is about, with a wave", () => {
    title("poseidon");
    expect(screen.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
      "What if? Choose what the wave smashes, and how big the wave is"
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The big wave"
    );
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      /^The Poseidon is not a real ship/
    );
  });
});

describe("the wreck picker (any ship in any wreck)", () => {
  it("shows a picture card for every wreck, her own starred", () => {
    const onWreck = jest.fn();
    render(
      <TitleScreen
        ship="lusitania"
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
    expect(within(group).getAllByRole("radio")).toHaveLength(25);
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

describe("the Olympic (spec R13, R21)", () => {
  it("words her afternoon, a What if with HMS Hawke's bow, and tells the grown-ups", () => {
    const collision = iconPath("collision");
    title("olympic");
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      "This is the Olympic, the Titanic's older sister, in 1911. The navy cruiser HMS Hawke crashed into her near Southampton; nobody was hurt, and she was mended. This game shows some of her passengers at the rail, all safe. Then everybody jumps into the water just for fun, and a big ship comes and picks up every one of them. That never really happened, and nobody is ever shown hurt. You can walk her open decks and some of her rooms."
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
      "The real afternoon"
    );
    const whatIf = screen.getByTestId("shipwreck-what-if");
    expect(whatIf).toHaveAccessibleName(
      "What if? Choose where HMS Hawke's bow hits"
    );
    expect(
      screen
        .getByTestId("shipwreck-story-card")
        .querySelector("path")!
        .getAttribute("d")
    ).toBe(collision);
    expect(collision).not.toBe(iconPath("iceberg"));
  });

  it("stars the Hawke crash in her wreck picker, as her real story", () => {
    const collision = iconPath("collision");
    render(
      <TitleScreen
        ship="olympic"
        wreck="olympic"
        onWreck={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    const button = screen.getByTestId("shipwreck-wreck-button");
    expect(button).toHaveAttribute("data-wreck", "olympic");
    expect(button).toHaveAccessibleName("More things that can happen to her");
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
    const from =
      rammer === "hawke" ? "shipwreck-wreck-button" : "shipwreck-crash-open";
    const onRammer = jest.fn();
    render(
      <TitleScreen
        ship={ship}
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
    fireEvent.click(screen.getByTestId(from));
    return onRammer;
  }

  it("the HMS Hawke card is the story alone: no row of ships", () => {
    hawkeCrash("titanic");
    expect(screen.queryByTestId("shipwreck-rammers")).toBeNull();
    expect(screen.getByTestId("shipwreck-wreck-olympic")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("shipwreck-crash-open")).toHaveAttribute(
      "data-chosen",
      "false"
    );
    // HMS Hawke keeps the story's Just like / Surprise choice.
    expect(screen.getByTestId("shipwreck-sink-choice")).toBeInTheDocument();
  });

  it("a ship crash offers HMS Hawke first, then every ship", () => {
    hawkeCrash("titanic", "fitzgerald");
    expect(screen.getByTestId("shipwreck-crash-open")).toHaveAttribute(
      "data-chosen",
      "true"
    );
    const group = screen.getByRole("radiogroup", {
      name: "Who bumps into her?",
    });
    const radios = within(group).getAllByRole("radio");
    expect(radios).toHaveLength(32);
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
    expect(onRammer).toHaveBeenLastCalledWith("icecream");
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

describe("what happens to her (docs/superpowers/specs/2026-12-29-shipwreck-find-everything-design.md)", () => {
  const spies = () => ({
    onWreck: jest.fn(),
    onRammer: jest.fn(),
    onKraken: jest.fn(),
    onRealNight: jest.fn(),
    onWhatIf: jest.fn(),
    onMovie: jest.fn(),
  });
  const show = (
    ship: ShipId,
    wreck: WreckId,
    more: Partial<Parameters<typeof TitleScreen>[0]> = {}
  ) => {
    const calls = spies();
    const props = { ship, wreck, likeStory: true, onLikeStory: () => {} };
    // The game keeps the kraken's ship, as Shipwreck.tsx does.
    function Game(next: Partial<Parameters<typeof TitleScreen>[0]>) {
      const [kraken, setKraken] = useState(more.krakenShip ?? null);
      const [isHome, setHome] = useState(true);
      return (
        <>
          <button data-testid="away" onClick={() => setHome((h) => !h)} />
          {isHome && (
            <TitleScreen
              {...props}
              {...calls}
              {...more}
              {...next}
              krakenShip={kraken}
              onKrakenShip={setKraken}
            />
          )}
        </>
      );
    }
    const view = render(<Game />);
    return {
      ...calls,
      show: (next: Partial<Parameters<typeof TitleScreen>[0]>) =>
        view.rerender(<Game {...next} />),
    };
  };
  const at = (id: string) => screen.getByTestId(`shipwreck-${id}`);

  it("Play plays the kraken once chosen, and her story again after", () => {
    const { onKraken, onRealNight } = show("titanic", "titanic");
    expect(at("story-card")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(at("kraken-title"));
    expect(onKraken).not.toHaveBeenCalled();
    expect(at("kraken-title")).toHaveAttribute("aria-pressed", "true");
    // A fight, not a film.
    expect(screen.queryByTestId("shipwreck-movie")).toBeNull();
    fireEvent.click(at("real-night"));
    expect(onKraken).toHaveBeenCalledTimes(1);
    expect(onRealNight).not.toHaveBeenCalled();
    fireEvent.click(at("story-card"));
    fireEvent.click(at("real-night"));
    expect(onRealNight).toHaveBeenCalledTimes(1);
    expect(onKraken).toHaveBeenCalledTimes(1);
  });

  it("plays what is lit after another ship or another disaster", () => {
    const { onKraken, onRealNight, show: next } = show("titanic", "titanic");
    fireEvent.click(at("kraken-title"));
    next({ wreck: "lusitania" });
    expect(at("wreck-button")).toHaveTextContent("Torpedo");
    expect(at("kraken-title")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(at("real-night"));
    next({ ship: "olympic", wreck: "olympic" });
    expect(at("story-card")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(at("real-night"));
    expect(onRealNight).toHaveBeenCalledTimes(2);
    expect(onKraken).not.toHaveBeenCalled();
  });

  it("the kraken comes to her own waters, not another ship's story", () => {
    const { onWreck } = show("titanic", "fitzgerald");
    fireEvent.click(at("kraken-title"));
    expect(onWreck).toHaveBeenCalledWith("titanic");
  });

  it("has no kraken for a ship it doesn't know", () => {
    show("arizona", "arizona");
    expect(screen.queryByTestId("shipwreck-kraken-title")).toBeNull();
  });

  it("keeps the kraken chosen on the way back from it", () => {
    show("titanic", "titanic", { krakenShip: "titanic" });
    expect(at("kraken-title")).toHaveAttribute("aria-pressed", "true");
  });

  it("doesn't bring the kraken back once something else is picked", () => {
    show("titanic", "titanic", { krakenShip: "titanic" });
    const awayAndBack = () => {
      fireEvent.click(screen.getByTestId("away"));
      fireEvent.click(screen.getByTestId("away"));
    };
    awayAndBack();
    expect(at("kraken-title")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(at("story-card"));
    awayAndBack();
    expect(at("story-card")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(at("kraken-title"));
    fireEvent.click(at("crash-open"));
    fireEvent.click(at("wreck-close"));
    awayAndBack();
    expect(at("kraken-title")).toHaveAttribute("aria-pressed", "false");
  });

  it("What if? opens the editor in one tap", () => {
    const { onWhatIf } = show("titanic", "titanic");
    fireEvent.click(at("what-if"));
    expect(onWhatIf).toHaveBeenCalledTimes(1);
  });

  it("Ship crash picks the Hawke crash's waters and the Fitzgerald", () => {
    const { onRammer, onWreck } = show("titanic", "titanic");
    fireEvent.click(at("crash-open"));
    expect(onWreck).toHaveBeenCalledWith("olympic");
    expect(onRammer).toHaveBeenCalledWith("fitzgerald");
    expect(at("wreck-tray")).toBeInTheDocument();
  });

  it("the Fitzgerald gets the Titanic bumping into her", () => {
    const { onRammer } = show("fitzgerald", "fitzgerald");
    fireEvent.click(at("crash-open"));
    expect(onRammer).toHaveBeenCalledWith("titanic");
  });

  it("Ship crash wears New! until one is played", () => {
    const { show: next } = show("titanic", "titanic", { rammedOnce: false });
    expect(at("crash-new")).toHaveTextContent("New!");
    next({ rammedOnce: true });
    expect(screen.queryByTestId("shipwreck-crash-new")).toBeNull();
  });

  it("the HMS Hawke card after a ship crash goes back to the story", () => {
    const { onRammer, onWreck } = show("titanic", "olympic", {
      rammer: "fitzgerald",
    });
    fireEvent.click(at("wreck-button"));
    fireEvent.click(at("wreck-olympic"));
    expect(onRammer).toHaveBeenCalledWith("hawke");
    expect(onWreck).toHaveBeenCalledWith("olympic");
  });

  it("the Olympic's own story after a ship crash is HMS Hawke's again", () => {
    const { onRammer, onWreck } = show("olympic", "olympic", {
      rammer: "poseidon",
    });
    expect(at("crash-open")).toHaveAttribute("data-chosen", "true");
    fireEvent.click(at("story-card"));
    expect(onRammer).toHaveBeenCalledWith("hawke");
    expect(onWreck).not.toHaveBeenCalled();
  });

  it("a ship with no wreck of her own has no star", () => {
    show("icon", "titanic");
    expect(at("story-card")).toHaveTextContent(/^Iceberg$/);
  });
});

describe("the three places", () => {
  const props = {
    ship: "titanic" as const,
    onRealNight: () => {},
    onWhatIf: () => {},
  };

  it("Games has every other game, each a tap away", () => {
    const games = {
      onUnplug: jest.fn(),
      onBath: jest.fn(),
      onChallenges: jest.fn(),
      onBeach: jest.fn(),
      onFilm: jest.fn(),
      onLineUp: jest.fn(),
    };
    render(<TitleScreen {...props} tab="games" games={games} />);
    const page = within(screen.getByRole("region", { name: "Games" }));
    for (const b of page.getAllByRole("button")) fireEvent.click(b);
    for (const f of Object.values(games)) expect(f).toHaveBeenCalledTimes(1);
  });

  it("My things has the stickers and photos, also with none yet", () => {
    const things = { onStickers: jest.fn(), onPhotos: jest.fn() };
    const { rerender } = render(
      <TitleScreen {...props} tab="things" things={things} />
    );
    const photos = () => screen.getByTestId("shipwreck-photos-open");
    expect(photos()).toHaveTextContent("None yet");
    fireEvent.click(photos());
    expect(things.onPhotos).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("shipwreck-stickers-open-book"));
    expect(things.onStickers).toHaveBeenCalledTimes(1);
    rerender(
      <TitleScreen
        {...props}
        tab="things"
        things={{ ...things, photoCount: "failed" }}
      />
    );
    expect(photos()).toHaveTextContent("Can't open them");
  });

  it("says which place is open and asks for another", () => {
    const onTab = jest.fn();
    render(<TitleScreen {...props} onTab={onTab} />);
    expect(screen.getByRole("button", { name: "Ships" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    fireEvent.click(screen.getByRole("button", { name: "Games" }));
    expect(onTab).toHaveBeenCalledWith("games");
  });
});

describe("the Icon of the Seas (spec R5, R6)", () => {
  function icon(likeStory = true) {
    render(
      <TitleScreen
        ship="icon"
        wreck="titanic"
        onWreck={() => {}}
        likeStory={likeStory}
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
  }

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
    expect(within(group).getAllByRole("radio")).toHaveLength(25);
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
        wreck="poseidon"
        onWreck={() => {}}
        likeStory
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
  }

  it("tells the grown-ups she is sailing today", () => {
    legend();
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
        wreck="titanic"
        onWreck={() => {}}
        likeStory
        onLikeStory={() => {}}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
  }

  it("tells the grown-ups she is sailing today", () => {
    wonder();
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
        wreck="normandie"
        onWreck={onWreck}
        onRealNight={() => {}}
        onWhatIf={() => {}}
      />
    );
    expect(screen.getByTestId("shipwreck-story-card")).toHaveTextContent(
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
  it("is a round button in the dock that starts the movie", () => {
    const onMovie = jest.fn();
    const onRealNight = jest.fn();
    render(
      <TitleScreen
        ship="titanic"
        onRealNight={onRealNight}
        onMovie={onMovie}
        onWhatIf={() => {}}
      />
    );
    const button = screen.getByRole("button", { name: /^Movie/ });
    expect(button).toHaveAttribute("data-testid", "shipwreck-movie");
    expect(button.querySelector("svg")).not.toBeNull();
    fireEvent.click(button);
    expect(onMovie).toHaveBeenCalledTimes(1);
    expect(onRealNight).not.toHaveBeenCalled();
  });

  it("is not offered without a handler", () => {
    title("titanic");
    expect(screen.queryByTestId("shipwreck-movie")).toBeNull();
  });
});

describe("one screen: the ship, Play and every ship (1.64)", () => {
  const screenFor = (
    props: Partial<Parameters<typeof TitleScreen>[0]> = {}
  ) => (
    <TitleScreen
      ship="lusitania"
      onRealNight={() => {}}
      onWhatIf={() => {}}
      {...props}
    />
  );

  it("shows the ship's name, Play and the picker together", () => {
    render(screenFor());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Shipwreck"
    );
    expect(screen.getByTestId("shipwreck-ship-name")).toHaveTextContent(
      "Lusitania"
    );
    expect(screen.getByTestId("shipwreck-real-night")).toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", { name: "Pick a ship" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-ship-lusitania")).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });

  it("tells a screen reader the ship on show, politely", () => {
    const { rerender } = render(screenFor());
    rerender(screenFor({ ship: "vasa" }));
    expect(
      screen
        .getAllByRole("status")
        .some((s) => s.textContent === "Now showing: Vasa")
    ).toBe(true);
  });

  it("shows her picture until her model is drawn", () => {
    const { rerender } = render(screenFor({ isShipDrawn: false }));
    const poster = screen.getByTestId("shipwreck-poster");
    expect(poster).toHaveClass("opacity-100");
    expect(
      within(poster).getByTestId("shipwreck-thumb-lusitania")
    ).toBeInTheDocument();
    rerender(screenFor({ isShipDrawn: true }));
    expect(screen.getByTestId("shipwreck-poster")).toHaveClass("opacity-0");
  });

  it("goes to the ship before or after her with the arrows", () => {
    const onShip = jest.fn();
    render(screenFor({ ship: "titanic", onShip }));
    fireEvent.click(screen.getByTestId("shipwreck-ship-next"));
    expect(onShip).toHaveBeenLastCalledWith(shipBeside("titanic", 1));
    fireEvent.click(screen.getByTestId("shipwreck-ship-prev"));
    expect(onShip).toHaveBeenLastCalledWith(shipBeside("titanic", -1));
  });

  it("offers Last time only for another ship", () => {
    const onShip = jest.fn();
    const { rerender } = render(screenFor({ lastShip: "lusitania", onShip }));
    expect(screen.queryByTestId("shipwreck-last-ship")).toBeNull();
    rerender(screenFor({ lastShip: "lexington", onShip }));
    const last = screen.getByTestId("shipwreck-last-ship");
    expect(last).toHaveTextContent("Last time");
    expect(last).toHaveAccessibleName(/Lexington/);
    fireEvent.click(last);
    expect(onShip).toHaveBeenCalledWith("lexington");
  });

  it("Ship crash opens the row of ships, takes focus there and gives it back", () => {
    render(
      screenFor({
        ship: "titanic",
        wreck: "olympic",
        onWreck: () => {},
        rammer: "fitzgerald",
        onRammer: () => {},
      })
    );
    const tile = screen.getByTestId("shipwreck-crash-open");
    fireEvent.click(tile);
    expect(
      screen.getByRole("dialog", {
        name: "Ship crash: pick a ship to bump into the Titanic",
      })
    ).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-rammer-fitzgerald")).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByTestId("shipwreck-wreck-tray")).toBeNull();
    expect(tile).toHaveFocus();
  });

  it("the chosen rammer shows apart from the focus ring", () => {
    render(
      screenFor({
        ship: "titanic",
        wreck: "olympic",
        onWreck: () => {},
        rammer: "fitzgerald",
        onRammer: () => {},
      })
    );
    fireEvent.click(screen.getByTestId("shipwreck-crash-open"));
    const chosen = screen.getByTestId("shipwreck-rammer-fitzgerald");
    // The choice is a border (and a tick), the focus a ring of another
    // colour: one can't hide the other, and the name is dark on amber.
    expect(chosen).toHaveClass("border-amber-300", "text-slate-950");
    expect(chosen).toHaveClass("focus-visible:ring-sky-300");
    expect(chosen).not.toHaveClass("text-white");
  });
});

describe("the Show people choice (1.78)", () => {
  const show = (ship: ShipId, people: PeopleMode, onPeople = jest.fn()) => {
    render(
      <TitleScreen
        ship={ship}
        onRealNight={() => {}}
        onWhatIf={() => {}}
        people={people}
        onPeople={onPeople}
      />
    );
    fireEvent.click(screen.getByTestId("shipwreck-about"));
    return onPeople;
  };

  it("is in the grown-ups' text, with all four", () => {
    const onPeople = show("titanic", "splash");
    const choice = within(screen.getByTestId("shipwreck-people-choice"));
    expect(choice.getAllByRole("radio").map((r) => r.textContent)).toEqual([
      "Off",
      "In the lifeboats",
      "Lifeboats and splashes",
      "Everybody jumps",
    ]);
    expect(
      screen.getByRole("radio", { name: "Lifeboats and splashes" })
    ).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "In the lifeboats" }));
    expect(onPeople).toHaveBeenCalledWith("boats");
    fireEvent.click(screen.getByRole("radio", { name: "Off" }));
    expect(onPeople).toHaveBeenLastCalledWith("off");
  });

  it.each([
    ["off", /This game shows only the ship\./],
    ["boats", /people getting away in her lifeboats, never anyone hurt/],
    ["splash", /Small boats pick up every one of them/],
    ["everyone", /shows everybody jumping or sliding into the water/],
  ] as const)("says what %s shows", (mode, words) => {
    show("titanic", mode);
    expect(screen.getByTestId("shipwreck-parent-line")).toHaveTextContent(
      words
    );
  });

  it.each(SHIP_IDS)("has Everybody jumps in plain sight on the %s", (ship) => {
    const onPeople = jest.fn();
    const props = { ship, onRealNight: () => {}, onWhatIf: () => {}, onPeople };
    const { rerender } = render(<TitleScreen {...props} people="off" />);
    const jumps = screen.getByRole("switch", { name: /Everybody jumps/ });
    expect(jumps).not.toBeChecked();
    fireEvent.click(jumps);
    expect(onPeople).toHaveBeenLastCalledWith("everyone");
    rerender(<TitleScreen {...props} people="everyone" />);
    expect(jumps).toBeChecked();
    fireEvent.click(jumps);
    expect(onPeople).toHaveBeenLastCalledWith("boats");
  });
});
