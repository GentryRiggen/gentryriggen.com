import { fireEvent, render, screen, within } from "@testing-library/react";
import type { Contract } from "@/lib/hardpoint/contracts/catalog";
import { DAY_MS, dayOf, NO_CONTRACTS } from "@/lib/hardpoint/contracts/state";
import type { SaveData } from "@/lib/hardpoint/save";
import { veteranSave } from "@/lib/hardpoint/testing/saves";
import Contracts, { hoursUntil, weekLeft } from "../Contracts";

/** Thursday 17 December 2026, 15:00 UTC: the week ends Monday. */
const THU = Date.UTC(2026, 11, 17, 15);

const contract = (patch: Partial<Contract>): Contract => ({
  id: "c1",
  kind: "daily",
  template: "kills",
  faction: null,
  poster: "rattlers",
  target: 10,
  scrap: 20,
  progress: 4,
  ...patch,
});

function saveWith(patch: Partial<SaveData["contracts"]>): SaveData {
  return { ...veteranSave(), contracts: { ...NO_CONTRACTS, ...patch } };
}

function show(save: SaveData, onSwap = jest.fn(), onBack = jest.fn()) {
  render(
    <Contracts
      save={save}
      faction="rattlers"
      nowMs={THU}
      onSwap={onSwap}
      onBack={onBack}
    />
  );
  return { onSwap, onBack };
}

describe("the Contracts screen", () => {
  it("shows the weekly first with its days left, then the dailies", () => {
    show(
      saveWith({
        weekly: contract({
          id: "w1",
          kind: "weekly",
          template: "win",
          target: 10,
          scrap: 80,
          progress: 3,
        }),
        daily: [
          contract({ id: "d1" }),
          contract({
            id: "d2",
            template: "winAs",
            faction: "quiet",
            target: 2,
            scrap: 25,
            progress: 0,
          }),
        ],
      })
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((r) => r.dataset.testid)).toEqual([
      "hp-contract-w1",
      "hp-contract-d1",
      "hp-contract-d2",
    ]);
    expect(screen.getByTestId("hp-contracts-week-left")).toHaveTextContent(
      "4 days left"
    );
    const weekly = screen.getByTestId("hp-contract-w1");
    expect(weekly).toHaveTextContent("Win 10 battles");
    expect(weekly).toHaveTextContent("3/10");
    expect(within(weekly).getByLabelText("Pays 80 Scrap")).toBeInTheDocument();
    // Posted by the leader of the faction it names, else the poster's.
    expect(screen.getByTestId("hp-contract-d2")).toHaveTextContent(
      "Win 2 battles as The Quiet"
    );
    expect(screen.getByTestId("hp-contract-d2")).toHaveTextContent("Wren");
    expect(screen.getByTestId("hp-contract-d1")).toHaveTextContent(
      "Boss Rattle"
    );
    expect(
      within(screen.getByTestId("hp-contract-d1")).getByRole("progressbar")
    ).toHaveAttribute("aria-valuenow", "4");
  });

  it("offers one swap a day on unstarted dailies, never on the weekly", () => {
    const { onSwap } = show(
      saveWith({
        weekly: contract({ id: "w1", kind: "weekly" }),
        daily: [contract({ id: "d1", progress: 0 }), contract({ id: "d2" })],
        swapDay: dayOf(THU) - 1,
      })
    );
    expect(screen.queryByTestId("hp-contract-swap-w1")).toBeNull();
    // Started: a swap would throw its progress away.
    expect(screen.queryByTestId("hp-contract-swap-d2")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-contract-swap-d1"));
    expect(onSwap).toHaveBeenCalledWith("d1");
  });

  it("has no Swap once today's is spent", () => {
    show(saveWith({ daily: [contract({ id: "d1" })], swapDay: dayOf(THU) }));
    expect(screen.queryByTestId("hp-contract-swap-d1")).toBeNull();
  });

  it("says when the next contract comes for an empty slot", () => {
    show(saveWith({ daily: [contract({ id: "d1" })] }));
    expect(screen.getByTestId("hp-contracts-next")).toHaveTextContent(
      "Next contract in 9h"
    );
    expect(screen.getByTestId("hp-contracts-weekly-done")).toBeInTheDocument();
  });

  it("has a way out at the top", () => {
    const { onBack } = show(saveWith({}));
    fireEvent.click(screen.getByTestId("hp-contracts-back"));
    expect(onBack).toHaveBeenCalled();
  });
});

describe("contract times", () => {
  it("rounds hours up, never to nothing", () => {
    expect(hoursUntil(THU + 30 * 60_000, THU)).toBe("1h");
    expect(hoursUntil(THU + 5 * 3_600_000 + 1, THU)).toBe("6h");
  });

  it("counts the weekly's days, then its hours", () => {
    const monday = Date.UTC(2026, 11, 21);
    expect(weekLeft(monday - 2 * DAY_MS)).toBe("2 days left");
    expect(weekLeft(monday - DAY_MS)).toBe("1 day left");
    expect(weekLeft(monday - 3 * 3_600_000)).toBe("Ends in 3h");
  });
});
