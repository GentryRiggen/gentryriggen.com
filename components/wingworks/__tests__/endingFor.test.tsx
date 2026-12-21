import { render, screen } from "@testing-library/react";
import type { FlightEvent } from "@/lib/wingworks/sim/flight";
import EndCard from "../flight/EndCard";
import { endingFor } from "../flight/track";

/** The card's title for an event, as the child sees it. */
function titleOf(event: FlightEvent, airborneOnce: boolean): string | null {
  const ending = endingFor(event, airborneOnce);
  if (!ending) return null;
  const noop = () => {};
  const { unmount } = render(
    <EndCard
      ending={ending}
      verdict="needs-wing"
      onHangar={noop}
      onFlyAgain={noop}
      onTakeOff={noop}
    />
  );
  const title = screen.getByRole("heading").textContent;
  unmount();
  return title;
}

describe("endingFor: which card a flight event brings", () => {
  it("stuck before ever flying: Can't lift off", () => {
    expect(endingFor({ type: "stuck" }, false)).toEqual({
      kind: "stuck",
      flew: false,
    });
    expect(titleOf({ type: "stuck" }, false)).toBe("Can't lift off");
  });

  it("stuck after flying: Stopped", () => {
    expect(endingFor({ type: "stuck" }, true)).toEqual({
      kind: "stuck",
      flew: true,
    });
    expect(titleOf({ type: "stuck" }, true)).toBe("Stopped");
  });

  it("a crash in the sea: Splashdown", () => {
    const e: FlightEvent = { type: "crash", cause: "water" };
    expect(endingFor(e, true)).toEqual({ kind: "crashed", cause: "water" });
    expect(titleOf(e, true)).toBe("Splashdown");
  });

  it("a crash on the ground: Crashed", () => {
    const e: FlightEvent = { type: "crash", cause: "ground" };
    expect(endingFor(e, true)).toEqual({ kind: "crashed", cause: "ground" });
    expect(titleOf(e, true)).toBe("Crashed");
  });

  it("the cockpit hit: Crashed", () => {
    const e: FlightEvent = { type: "crash", cause: "cockpit" };
    expect(endingFor(e, false)).toEqual({ kind: "crashed", cause: "cockpit" });
    expect(titleOf(e, false)).toBe("Crashed");
  });

  it("landed: Landed", () => {
    const e: FlightEvent = { type: "landed", runway: "home", where: "runway" };
    expect(endingFor(e, true)).toEqual({ kind: "landed", where: "runway" });
    expect(titleOf(e, true)).toBe("Landed");
  });

  it("landed on the sea or in a field: Landed, and where", () => {
    for (const where of ["water", "field"] as const) {
      const e: FlightEvent = { type: "landed", runway: null, where };
      expect(endingFor(e, true)).toEqual({ kind: "landed", where });
      expect(titleOf(e, true)).toBe("Landed");
    }
  });

  it("landed with no way to push off again: stranded", () => {
    const e: FlightEvent = { type: "landed", runway: null, where: "water" };
    expect(endingFor(e, true, false)).toEqual({
      kind: "landed",
      where: "water",
      stranded: true,
    });
    expect(endingFor(e, true, true)).toEqual({
      kind: "landed",
      where: "water",
    });
  });

  it.each<FlightEvent>([
    { type: "liftoff" },
    { type: "touchdown", speed: 1 },
    { type: "fuel-out" },
    { type: "bounds" },
    { type: "tear", uids: ["a"], speed: 9 },
    { type: "splash" },
    { type: "boost" },
    { type: "drop", uids: ["b"] },
    { type: "chute" },
  ])("$type ends nothing", (e) => {
    expect(endingFor(e, true)).toBeNull();
    expect(endingFor(e, false)).toBeNull();
  });
});
