import { fireEvent, render, screen } from "@testing-library/react";
import type { CardId, Doctrine } from "@/lib/hardpoint/battle/types";
import { BLITZ, VANGUARD, copies } from "@/lib/hardpoint/deck/presets";
import { ALL_DOCTRINES } from "@/lib/hardpoint/deck/rules";
import { NO_RECORD } from "@/lib/hardpoint/match";
import type { DeckSlot } from "@/lib/hardpoint/save";
import DeckEditor from "../DeckEditor";
import DeckSlots from "../DeckSlots";

function slot(cards: readonly CardId[], name = "Test"): DeckSlot {
  return { name, cards, record: NO_RECORD };
}

function renderEditor(
  cards: readonly CardId[],
  unlocked: readonly Doctrine[] = ALL_DOCTRINES
) {
  const onSave = jest.fn();
  const onCancel = jest.fn();
  render(
    <DeckEditor
      deck={slot(cards)}
      unlocked={unlocked}
      fallbackName="Deck 1"
      onSave={onSave}
      onCancel={onCancel}
    />
  );
  return { onSave, onCancel };
}

describe("the deck editor", () => {
  it("a legal deck is ready and saves with its name", () => {
    const { onSave } = renderEditor(BLITZ.cards);
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("15/15");
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Ready to battle."
    );
    fireEvent.change(screen.getByTestId("hp-deck-name"), {
      target: { value: "  Speedy  " },
    });
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    expect(onSave).toHaveBeenCalledWith({
      name: "Speedy",
      cards: BLITZ.cards,
      record: NO_RECORD,
    });
  });

  it("taps add and remove cards, with copy counts and the limit", () => {
    renderEditor([]);
    expect(screen.getByTestId("hp-deck-save")).toBeDisabled();
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Needs 15 cards (has 0)"
    );
    fireEvent.click(screen.getByTestId("hp-tab-assault"));
    const lancer = screen.getByTestId("hp-pool-lancer");
    fireEvent.click(lancer);
    fireEvent.click(lancer);
    expect(screen.getByTestId("hp-pool-count-lancer")).toHaveTextContent("2/2");
    expect(lancer).toHaveAttribute("aria-disabled", "true");
    // A third does nothing.
    fireEvent.click(lancer);
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("2/15");
    expect(screen.getByTestId("hp-deck-card-lancer")).toHaveTextContent("×2");
    fireEvent.click(screen.getByTestId("hp-deck-card-lancer"));
    expect(screen.getByTestId("hp-pool-count-lancer")).toHaveTextContent("1/2");
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("1/15");
  });

  it("names a third doctrine as the problem, and Save waits", () => {
    const cards: CardId[] = [
      ...copies(2, "scout"),
      ...copies(2, "lancer"),
      ...copies(2, "strider"),
      ...copies(2, "overcharge"),
      ...copies(2, "stalker"),
      ...copies(2, "brawler"),
      ...copies(2, "fieldRepair"),
      "artillery",
    ];
    renderEditor(cards);
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Only 2 doctrines: remove Siege or Shadow"
    );
    expect(screen.getByTestId("hp-deck-save")).toBeDisabled();
    fireEvent.click(screen.getByTestId("hp-deck-card-artillery"));
    fireEvent.click(screen.getByTestId("hp-tab-neutral"));
    // Still 14: one short.
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Needs 15 cards (has 14)"
    );
    fireEvent.click(screen.getByTestId("hp-tab-assault"));
    expect(screen.getByTestId("hp-pool-lancer")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("shows a locked doctrine's cards greyed, with when they unlock", () => {
    const { onSave } = renderEditor(VANGUARD.cards, ["assault", "shadow"]);
    expect(screen.getByTestId("hp-tab-siege")).toHaveAttribute(
      "data-locked",
      "true"
    );
    expect(screen.getByTestId("hp-tab-assault")).toHaveAttribute(
      "data-locked",
      "false"
    );
    fireEvent.click(screen.getByTestId("hp-tab-siege"));
    expect(screen.getByTestId("hp-pool-locked")).toHaveTextContent(
      "Siege unlocks at Sergeant on the ranked ladder."
    );
    expect(screen.getByTestId("hp-pool-lock-artillery")).toHaveTextContent(
      "Unlocks at Sergeant"
    );
    // Tapping a locked card adds nothing.
    fireEvent.click(screen.getByTestId("hp-deck-card-scout"));
    fireEvent.click(screen.getByTestId("hp-pool-spotter"));
    expect(screen.getByTestId("hp-deck-count")).toHaveTextContent("14/15");
    expect(screen.queryByTestId("hp-deck-card-spotter")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-deck-save"));
    expect(onSave).not.toHaveBeenCalled();
  });

  it("names a locked doctrine as a problem in a deck that has it", () => {
    renderEditor(BLITZ.cards, ["assault", "shadow"]);
    expect(screen.getByTestId("hp-deck-problems")).toHaveTextContent(
      "Siege unlocks at Sergeant"
    );
    expect(screen.getByTestId("hp-deck-save")).toBeDisabled();
  });

  it("Cancel leaves without saving", () => {
    const { onSave, onCancel } = renderEditor(BLITZ.cards);
    fireEvent.click(screen.getByTestId("hp-back"));
    expect(onCancel).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("the deck list", () => {
  it("shows each deck as ready or not, and opens one to edit", () => {
    const onEdit = jest.fn();
    render(
      <DeckSlots
        decks={[slot(BLITZ.cards, "Blitz"), slot([], "Empty")]}
        unlocked={ALL_DOCTRINES}
        onEdit={onEdit}
        onBack={() => {}}
      />
    );
    expect(screen.getByTestId("hp-deck-slot-0")).toHaveAttribute(
      "data-valid",
      "true"
    );
    expect(screen.getByTestId("hp-deck-slot-1")).toHaveAttribute(
      "data-valid",
      "false"
    );
    expect(screen.getByTestId("hp-deck-slot-1")).toHaveTextContent(
      "Needs 15 cards (has 0)"
    );
    fireEvent.click(screen.getByTestId("hp-deck-slot-1"));
    expect(onEdit).toHaveBeenCalledWith(1);
  });
});
