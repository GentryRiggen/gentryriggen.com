import { act, render, screen } from "@testing-library/react";
import { dollarPeoplePlan } from "@/lib/shipwreck/leaky/people";
import {
  centsLost,
  dollarsText,
  isBigFinish,
  peopleSafe,
} from "@/lib/shipwreck/leaky/moneyLost";
import {
  createPlaybackStore,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { runStart, type RunChoice } from "@/lib/shipwreck/runStart";
import { getShip, specFor } from "@/lib/shipwreck/ships";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import MoneyLost, { MoneyFinish } from "../MoneyLost";

/** Her counter (R6): from her run, exactly a dollar, only in her story. */

function play(
  spec: ShipSpec = winterhaven,
  choice: RunChoice | null = null
): PlaybackStore {
  const run = runStart(
    spec,
    choice ? "whatif" : "real",
    choice ?? { ids: [] },
    false
  );
  const store = createPlaybackStore();
  store.getState().start(run.spec, run.openings, run.options);
  store.getState().pump(Infinity);
  store.getState().pause();
  return store;
}

const seek = (store: PlaybackStore, t: number) =>
  act(() => store.getState().seek(t));

describe("the money", () => {
  it.each([[null], [{ ids: ["bow"] }], [{ ids: ["cabin"] }]])(
    "goes up with the water to exactly one dollar as she goes under (%j)",
    (choice) => {
      const { track } = play(winterhaven, choice).getState();
      const sank = track!.sankAtT!;
      let was = 0;
      for (let t = -10; t < sank; t += 0.5) {
        const cents = centsLost(track, t);
        expect(cents).toBeGreaterThanOrEqual(was);
        expect(cents).toBeLessThan(100);
        was = cents;
      }
      expect(was).toBeGreaterThanOrEqual(95);
      expect(centsLost(track, 0)).toBe(0);
      expect(centsLost(track, sank)).toBe(100);
      expect(centsLost(track, track!.endT)).toBe(100);
      expect(isBigFinish(track, sank - 0.1)).toBe(false);
      expect(isBigFinish(track, sank + 1)).toBe(true);
    }
  );

  it("is written as money", () => {
    expect([0, 7, 42, 100].map(dollarsText)).toEqual([
      "$0.00",
      "$0.07",
      "$0.42",
      "$1.00",
    ]);
  });

  it("calls nobody safe until they are in the little boat", () => {
    const { track } = play().getState();
    const plan = dollarPeoplePlan(track, winterhaven)!;
    expect(peopleSafe(null, 5, false).words).toBe("5 aboard");
    expect(peopleSafe(plan, 20, true).words).toBe("5 aboard");
    expect(peopleSafe(plan, plan.firstJumpT + 0.5, true).words).toBe(
      "0 of 5 safe"
    );
    expect(peopleSafe(plan, plan.allSafeT, true).words).toBe("5 of 5 safe");
    // Nobody has to leave a boat that stays up.
    expect(peopleSafe(null, 5, true).words).toBe("5 of 5 safe");
  });
});

describe("the counter", () => {
  it("counts her real morning, then finishes big and says so once", () => {
    const store = play();
    const { sankAtT } = store.getState().track!;
    render(
      <>
        <MoneyLost store={store} />
        <MoneyFinish store={store} />
      </>
    );
    seek(store, 0);
    expect(screen.getByTestId("shipwreck-money-total")).toHaveTextContent(
      "$0.00"
    );
    expect(screen.getByTestId("shipwreck-people-safe")).toHaveTextContent(
      "5 aboard"
    );
    seek(store, 170);
    expect(screen.getByTestId("shipwreck-money-total").textContent).toMatch(
      /^\$0\.[4-9]\d$/
    );
    // No chatter: the count is never read out on its way up.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByTestId("shipwreck-money-finish")).toBeNull();
    seek(store, sankAtT! + 1);
    expect(screen.getByTestId("shipwreck-money-total")).toHaveTextContent(
      "$1.00"
    );
    expect(screen.getByRole("status")).toHaveTextContent(/All five are safe/);
    expect(screen.getByTestId("shipwreck-money-finish")).toBeInTheDocument();
    seek(store, sankAtT! + 12);
    expect(screen.queryByTestId("shipwreck-money-finish")).toBeNull();
  });

  it("stays at $0.00, with all five safe, when every leak is plugged", () => {
    const store = play(winterhaven, { ids: [], leaksPlugged: true });
    render(
      <>
        <MoneyLost store={store} />
        <MoneyFinish store={store} />
      </>
    );
    seek(store, 100);
    expect(screen.getByTestId("shipwreck-money-total")).toHaveTextContent(
      "$0.00"
    );
    expect(screen.getByTestId("shipwreck-people-safe")).toHaveTextContent(
      "5 of 5 safe"
    );
    expect(screen.queryByTestId("shipwreck-money-finish")).toBeNull();
  });

  it.each([
    ["another ship in her lake", specFor("vasa", "winterhaven")],
    ["her in the Titanic's story", specFor("winterhaven", "titanic")],
    ["any other ship", getShip("titanic")],
  ])("is not there for %s", (_name, spec) => {
    const store = createPlaybackStore();
    store.getState().start(spec, [...spec.realNight], {});
    const { container } = render(
      <>
        <MoneyLost store={store} />
        <MoneyFinish store={store} />
      </>
    );
    expect(container).toBeEmptyDOMElement();
  });
});
