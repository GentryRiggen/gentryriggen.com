import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import {
  IRON_LINE,
  RATTLE_RUSH,
  STILL_WATER,
  swapCard,
} from "@/lib/hardpoint/deck/presets";
import { defaultCover } from "@/lib/hardpoint/deck/cover";
import { copiesOf, offFaction } from "@/lib/hardpoint/deck/rules";
import { NO_RECORD } from "@/lib/hardpoint/match";
import {
  type DeckSlot,
  emptySave,
  withFirstFaction,
} from "@/lib/hardpoint/save";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import DeckEditor from "../DeckEditor";
import DeckSlots from "../DeckSlots";
import StarterDeck from "../StarterDeck";
import { type Wallet, buyItem, newTrees } from "@/lib/hardpoint/tree/tree";

function slot(
  cards: readonly CardId[],
  faction: FactionId = "rattlers",
  name = "Test"
): DeckSlot {
  return { name, faction, cards, record: NO_RECORD };
}

/** The editor over a wallet: what is bought is owned from then on. */
function Bench({
  deck,
  factions,
  scrap: start,
  onSave,
  onCancel,
}: {
  deck: DeckSlot;
  factions?: FactionId[];
  scrap: number;
  onSave: (deck: DeckSlot, isUsed: boolean) => void;
  onCancel: () => void;
}) {
  const [wallet, setWallet] = useState<Wallet>({
    career: {
      ...emptySave().career,
      unlocked: ["brass", "rattlers", "quiet", "overwatch"],
    },
    scrap: start,
    trees: newTrees(),
  });
  return (
    <DeckEditor
      deck={deck}
      factions={factions}
      scrap={wallet.scrap}
      trees={wallet.trees}
      onBuy={(faction, id) =>
        setWallet((w) => ({ ...w, ...buyItem(w, faction, id) }))
      }
      fallbackName="Deck 1"
      onSave={onSave}
      onCancel={onCancel}
    />
  );
}

function renderEditor(
  cards: readonly CardId[],
  faction: FactionId,
  scrap = 0,
  factions?: FactionId[]
) {
  const onSave = jest.fn();
  const onCancel = jest.fn();
  render(
    <Bench
      deck={slot(cards, faction)}
      factions={factions}
      scrap={scrap}
      onSave={onSave}
      onCancel={onCancel}
    />
  );
  return { onSave, onCancel };
}

describe("the deck editor", () => {
  it("a legal deck is ready and saves with its name and faction", () => {
    const { onSave } = renderEditor(RATTLE_RUSH.cards, "rattlers");
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("20/20");
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Ready to battle."
    );
    fireEvent.change(screen.getByTestId("hp-deck-name"), {
      target: { value: "  Speedy  " },
    });
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    const saved = {
      name: "Speedy",
      faction: "rattlers",
      cards: RATTLE_RUSH.cards,
      record: NO_RECORD,
    };
    expect(onSave).toHaveBeenLastCalledWith(saved, false);
    fireEvent.click(screen.getByTestId("hp-deck-save-use"));
    expect(onSave).toHaveBeenLastCalledWith(saved, true);
  });

  it("says the rules in one line, and why a card won't go in", () => {
    renderEditor(RATTLE_RUSH.cards, "rattlers");
    expect(screen.getByTestId("hp-deck-rules")).toHaveTextContent(
      "20 cards · up to 2 of each · Rattlers and Neutral"
    );
    const state = screen.getByTestId("hp-deck-problems");
    fireEvent.click(screen.getByTestId("hp-pool-ripsaw"));
    expect(state).toHaveTextContent("The deck is full. Take a card out first.");
    fireEvent.click(screen.getByTestId("hp-deck-card-militia"));
    expect(state).toHaveTextContent("Add 1 more card");
    fireEvent.click(screen.getByTestId("hp-pool-scout"));
    expect(state).toHaveTextContent("2 Scouts is the most a deck can have.");
    fireEvent.click(screen.getByTestId("hp-pool-ripsaw"));
    expect(state).toHaveTextContent("Ready to battle.");
  });

  it("buys a special card in the pool, and it goes straight in", () => {
    const base = [...RATTLE_RUSH.cards];
    base.splice(base.indexOf("militia"), 1);
    const { onSave } = renderEditor(base, "rattlers", 70);
    expect(screen.getByTestId("hp-deck-scrap")).toHaveTextContent("70 Scrap");
    const count = screen.getByTestId("hp-pool-count-wrecker");
    expect(count).toHaveTextContent("60 Scrap");
    fireEvent.click(screen.getByTestId("hp-pool-wrecker"));
    expect(screen.getByTestId("hp-buy-dialog")).toHaveTextContent(
      "Buy Wrecker?"
    );
    fireEvent.click(screen.getByTestId("hp-buy-confirm"));
    expect(screen.queryByTestId("hp-buy-dialog")).toBeNull();
    expect(screen.getByTestId("hp-deck-scrap")).toHaveTextContent("10 Scrap");
    expect(count).toHaveTextContent("0 of 2 in deck");
    fireEvent.click(screen.getByTestId("hp-pool-wrecker"));
    expect(count).toHaveTextContent("1 of 2 in deck");
    fireEvent.click(screen.getByTestId("hp-deck-save-use"));
    expect(onSave.mock.calls[0][0].cards).toContain("wrecker");
  });

  it("short of the price, it says how much more, and sells nothing", () => {
    renderEditor([], "rattlers", 42);
    fireEvent.click(screen.getByTestId("hp-pool-wrecker"));
    expect(screen.getByTestId("hp-buy-dialog")).toHaveTextContent(
      "60 Scrap. You have 42, 18 short."
    );
    expect(screen.queryByTestId("hp-buy-confirm")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-buy-cancel"));
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("0/20");
    expect(screen.getByTestId("hp-deck-scrap")).toHaveTextContent("42 Scrap");
  });

  it("taps add and remove cards, with copy counts and the limit", () => {
    renderEditor([], "rattlers");
    expect(screen.getByTestId("hp-deck-save")).toBeDisabled();
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Add 20 cards"
    );
    const lancer = screen.getByTestId("hp-pool-lancer");
    fireEvent.click(lancer);
    fireEvent.click(lancer);
    expect(screen.getByTestId("hp-pool-count-lancer")).toHaveTextContent(
      "2 of 2 in deck"
    );
    expect(lancer).toHaveAttribute("aria-disabled", "true");
    // A third does nothing.
    fireEvent.click(lancer);
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("2/20");
    expect(screen.getByTestId("hp-deck-card-lancer")).toHaveTextContent("×2");
    fireEvent.click(screen.getByTestId("hp-deck-card-lancer"));
    expect(screen.getByTestId("hp-pool-count-lancer")).toHaveTextContent(
      "1 of 2 in deck"
    );
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("1/20");
  });

  it("shows only the faction's cards, with Neutral ones apart", () => {
    renderEditor([], "brass");
    const own = screen.getByTestId("hp-pool");
    const neutral = screen.getByTestId("hp-pool-neutral");
    for (const id of ["bulwark", "mortar", "barrage", "artillery"]) {
      expect(own).toContainElement(screen.getByTestId(`hp-pool-${id}`));
    }
    for (const id of ["militia", "brawler", "fieldRepair", "flare"]) {
      expect(neutral).toContainElement(screen.getByTestId(`hp-pool-${id}`));
    }
    // Other factions' cards aren't offered at all.
    expect(screen.queryByTestId("hp-pool-scout")).toBeNull();
    expect(screen.queryByTestId("hp-pool-stalker")).toBeNull();
    expect(screen.queryByTestId("hp-pool-dronebay")).toBeNull();
    expect(screen.getByTestId("hp-deck-leader")).toHaveTextContent(
      /Marshal Vane.*Dug In/
    );
  });

  it("switching faction asks first, then drops the other faction's cards; Cancel keeps the deck", () => {
    const { onSave, onCancel } = renderEditor(RATTLE_RUSH.cards, "rattlers");
    const own = offFaction(RATTLE_RUSH.cards, "quiet").reduce(
      (n, id) => n + copiesOf(RATTLE_RUSH.cards, id),
      0
    );
    fireEvent.click(screen.getByTestId("hp-faction-pick-quiet"));
    // Its Rattlers cards would go: it asks, and Keep changes nothing.
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      `Switch to Quiet?${own} Rattlers cards will be taken out.`
    );
    fireEvent.click(screen.getByText("Keep Rattlers"));
    expect(screen.getByTestId("hp-deck-editor")).toHaveAttribute(
      "data-faction",
      "rattlers"
    );
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("20/20");
    fireEvent.click(screen.getByTestId("hp-faction-pick-quiet"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    expect(screen.getByTestId("hp-deck-editor")).toHaveAttribute(
      "data-faction",
      "quiet"
    );
    expect(screen.getByTestId("hp-faction-pick-quiet")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    // Only the Neutral cards stay.
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent(
      `${20 - own}/20`
    );
    expect(screen.queryByTestId("hp-deck-card-scout")).toBeNull();
    expect(screen.getByTestId("hp-deck-card-brawler")).toHaveTextContent("×2");
    expect(screen.getByTestId("hp-pool-stalker")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-pool-scout")).toBeNull();
    expect(screen.getByTestId("hp-deck-leader")).toHaveTextContent(/Wren/);
    expect(screen.getByTestId("hp-deck-save")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(onCancel).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("with nothing to take out, switching faction doesn't ask", () => {
    renderEditor([], "rattlers");
    fireEvent.click(screen.getByTestId("hp-faction-pick-quiet"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByTestId("hp-deck-editor")).toHaveAttribute(
      "data-faction",
      "quiet"
    );
  });

  it("a deck rebuilt in a new faction saves with it", () => {
    const { onSave } = renderEditor(STILL_WATER.cards, "quiet");
    fireEvent.click(screen.getByTestId("hp-faction-pick-brass"));
    fireEvent.click(screen.getByTestId("hp-confirm"));
    const brass = ["bulwark", "mortar", "barrage", "artillery"];
    for (const id of [
      ...brass,
      "loader",
      "breacher",
      "rangingShot",
      "grudge",
    ]) {
      fireEvent.click(screen.getByTestId(`hp-pool-${id}`));
      fireEvent.click(screen.getByTestId(`hp-pool-${id}`));
    }
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("20/20");
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ faction: "brass" }),
      false
    );
  });

  it("names off-faction cards as the problem, and Save waits", () => {
    const cards: CardId[] = swapCard(IRON_LINE.cards, "artillery", "scout");
    renderEditor(cards, "brass");
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Not Brass Legion cards: take out Scouts"
    );
    expect(screen.getByTestId("hp-deck-save")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-deck-card-scout"));
    fireEvent.click(screen.getByTestId("hp-pool-artillery"));
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Ready to battle."
    );
  });
});

describe("naming a deck and its cover (0.82.0)", () => {
  it("the name says it can be typed over, and a tap selects it whole", () => {
    renderEditor(RATTLE_RUSH.cards, "rattlers");
    const name = screen.getByTestId("hp-deck-name") as HTMLInputElement;
    expect(screen.getByLabelText("Name")).toBe(name);
    fireEvent.focus(name);
    expect(name.selectionStart).toBe(0);
    expect(name.selectionEnd).toBe("Test".length);
  });

  it("shows the most expensive card until one is picked, then saves the pick", () => {
    const { onSave } = renderEditor(RATTLE_RUSH.cards, "rattlers");
    const button = screen.getByTestId("hp-deck-cover");
    const shown = defaultCover(RATTLE_RUSH.cards)!;
    expect(button.querySelector("[data-cover]")).toHaveAttribute(
      "data-cover",
      shown
    );
    fireEvent.click(button);
    const picker = screen.getByTestId("hp-cover-picker");
    // One of each card in the deck, the current one pressed.
    expect(screen.getByTestId(`hp-cover-${shown}`)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(picker.querySelectorAll("button[aria-pressed]")).toHaveLength(
      new Set(RATTLE_RUSH.cards).size
    );
    // A plain list of buttons, never radios outside a radio group.
    expect(picker.querySelector('[role="radio"], [role="radiogroup"]')).toBe(
      null
    );
    fireEvent.click(screen.getByTestId("hp-cover-flare"));
    expect(screen.queryByTestId("hp-cover-picker")).toBeNull();
    expect(button.querySelector("[data-cover]")).toHaveAttribute(
      "data-cover",
      "flare"
    );
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ cover: "flare" }),
      false
    );
  });

  it("a cover taken out of the deck falls back, and isn't saved", () => {
    const { onSave } = renderEditor(RATTLE_RUSH.cards, "rattlers");
    fireEvent.click(screen.getByTestId("hp-deck-cover"));
    fireEvent.click(screen.getByTestId("hp-cover-getaway"));
    // The deck's one Getaway out: the cover goes back to the default.
    fireEvent.click(screen.getByTestId("hp-deck-card-getaway"));
    expect(
      screen.getByTestId("hp-deck-cover").querySelector("[data-cover]")
    ).toHaveAttribute("data-cover", defaultCover(RATTLE_RUSH.cards)!);
    // Back to 20 with a second Ripsaw, so it can be saved.
    fireEvent.click(screen.getByTestId("hp-deck-card-ripsaw"));
    fireEvent.click(screen.getByTestId("hp-pool-ripsaw"));
    fireEvent.click(screen.getByTestId("hp-pool-ripsaw"));
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    const [saved] = onSave.mock.lastCall as [DeckSlot];
    expect(saved.cards).not.toContain("getaway");
    expect("cover" in saved).toBe(false);
  });

  it("Done or Escape closes the cover picker and keeps the cover", () => {
    const { onSave } = renderEditor(RATTLE_RUSH.cards, "rattlers");
    const cover = () =>
      screen.getByTestId("hp-deck-cover").querySelector("[data-cover]");
    fireEvent.click(screen.getByTestId("hp-deck-cover"));
    fireEvent.click(screen.getByTestId("hp-cover-flare"));
    fireEvent.click(screen.getByTestId("hp-deck-cover"));
    fireEvent.click(screen.getByTestId("hp-cover-done"));
    expect(screen.queryByTestId("hp-cover-picker")).toBeNull();
    expect(cover()).toHaveAttribute("data-cover", "flare");
    fireEvent.click(screen.getByTestId("hp-deck-cover"));
    fireEvent.keyDown(screen.getByTestId("hp-cover-picker"), {
      key: "Escape",
    });
    expect(screen.queryByTestId("hp-cover-picker")).toBeNull();
    expect(cover()).toHaveAttribute("data-cover", "flare");
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ cover: "flare" }),
      false
    );
  });

  it("follows the deck's own cover when it changes while open", () => {
    const props = {
      scrap: 0,
      onSave: jest.fn(),
      onCancel: jest.fn(),
    };
    const { rerender } = render(
      <Bench deck={slot(RATTLE_RUSH.cards, "rattlers")} {...props} />
    );
    rerender(
      <Bench
        deck={{ ...slot(RATTLE_RUSH.cards, "rattlers"), cover: "getaway" }}
        {...props}
      />
    );
    expect(
      screen.getByTestId("hp-deck-cover").querySelector("[data-cover]")
    ).toHaveAttribute("data-cover", "getaway");
  });

  it("an empty deck has no cover to pick yet", () => {
    renderEditor([], "rattlers");
    expect(screen.getByTestId("hp-deck-cover")).toBeDisabled();
  });
});

describe("the deck list", () => {
  it("shows each deck's faction, ready or not, and opens one to edit", () => {
    const onEdit = jest.fn();
    const onUpgrades = jest.fn();
    render(
      <DeckSlots
        decks={[
          slot(RATTLE_RUSH.cards, "rattlers", "Rush"),
          slot([], "brass", "Empty"),
        ]}
        career={veteranSave().career}
        selectedDeck={0}
        onEdit={onEdit}
        onViewStarter={() => {}}
        faction="rattlers"
        scrap={42}
        trees={newTrees()}
        onUpgrades={onUpgrades}
        onBack={() => {}}
      />
    );
    expect(screen.getByTestId("hp-deck-slot-0")).toHaveAttribute(
      "data-valid",
      "true"
    );
    expect(screen.getByTestId("hp-deck-slot-0")).toHaveTextContent(
      "Red Rattlers"
    );
    expect(screen.getByTestId("hp-deck-slot-1")).toHaveAttribute(
      "data-valid",
      "false"
    );
    expect(screen.getByTestId("hp-deck-slot-0")).toHaveTextContent("In use");
    expect(screen.getByTestId("hp-deck-slot-1")).toHaveTextContent(
      "Build a deck here."
    );
    // Each deck wears its cover (0.82.0): the pick, else its priciest card.
    expect(
      screen.getByTestId("hp-deck-slot-0").querySelector("[data-cover]")
    ).toHaveAttribute("data-cover", defaultCover(RATTLE_RUSH.cards)!);
    expect(
      screen.getByTestId("hp-deck-slot-1").querySelector("[data-cover]")
    ).toHaveAttribute("data-cover", "none");
    expect(
      screen.getByTestId("hp-deck-starter-brass").querySelector("[data-cover]")
    ).toHaveAttribute("data-cover", defaultCover(IRON_LINE.cards)!);
    fireEvent.click(screen.getByTestId("hp-deck-slot-1"));
    expect(onEdit).toHaveBeenCalledWith(1);
    const upgrades = screen.getByTestId("hp-decks-upgrades");
    expect(upgrades).toHaveTextContent("Next: Wrecker · 42 of 60 Scrap");
    fireEvent.click(upgrades);
    expect(onUpgrades).toHaveBeenCalled();
  });
});

describe("a new player's decks (0.15.0)", () => {
  const career = withFirstFaction(emptySave(), "quiet", () => 0.5).career;

  it("show the starter, read-only, and no own decks before Corporal", () => {
    const onViewStarter = jest.fn();
    render(
      <DeckSlots
        decks={[slot(STILL_WATER.cards, "quiet", "Mine")]}
        career={career}
        selectedDeck="quiet"
        onEdit={() => {}}
        onViewStarter={onViewStarter}
        faction="quiet"
        scrap={0}
        trees={newTrees()}
        onUpgrades={() => {}}
        onBack={() => {}}
      />
    );
    const starter = screen.getByTestId("hp-deck-starter-quiet");
    expect(starter).toHaveTextContent("In use");
    expect(screen.queryByTestId("hp-deck-slot-0")).toBeNull();
    expect(screen.getByTestId("hp-decks")).toHaveTextContent(
      "You can build your own decks from Corporal."
    );
    expect(screen.getByTestId("hp-decks-locked")).toHaveTextContent(
      "Brass Legion"
    );
    expect(screen.queryByTestId("hp-deck-starter-brass")).toBeNull();
    fireEvent.click(starter);
    expect(onViewStarter).toHaveBeenCalledWith("quiet");
  });

  it("the starter reads only: its cards and a lock", () => {
    render(<StarterDeck faction="quiet" canEdit={false} onBack={() => {}} />);
    expect(screen.getByTestId("hp-starter-lock")).toHaveTextContent("Corporal");
    expect(screen.getByTestId("hp-starter-card-stalker")).toHaveTextContent(
      "×2"
    );
    expect(screen.queryByTestId("hp-starter-copy")).toBeNull();
  });

  it("the editor offers only factions whose decks are open", () => {
    renderEditor(IRON_LINE.cards, "brass", 0, ["quiet"]);
    // A Brass deck opens as a Quiet one: Brass's own cards are gone.
    expect(screen.getByTestId("hp-deck-editor")).toHaveAttribute(
      "data-faction",
      "quiet"
    );
    expect(screen.getByTestId("hp-faction-pick-brass")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    fireEvent.click(screen.getByTestId("hp-faction-pick-brass"));
    expect(screen.getByTestId("hp-deck-editor")).toHaveAttribute(
      "data-faction",
      "quiet"
    );
  });
});
