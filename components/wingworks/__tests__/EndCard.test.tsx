import { fireEvent, render, screen } from "@testing-library/react";
import EndCard from "../flight/EndCard";
import { fuelColour } from "../flight/FlightHud";
import type { Ending } from "../flight/track";
import type { VerdictKind } from "@/lib/wingworks/sim/verdict";

function show(ending: Ending, verdict: VerdictKind | null = null) {
  const onHangar = jest.fn();
  const onFlyAgain = jest.fn();
  const onTakeOff = jest.fn();
  render(
    <EndCard
      ending={ending}
      verdict={verdict}
      onHangar={onHangar}
      onFlyAgain={onFlyAgain}
      onTakeOff={onTakeOff}
    />
  );
  return { onHangar, onFlyAgain, onTakeOff };
}

const button = (name: RegExp) => screen.queryByRole("button", { name });

describe("EndCard: how each flight ends", () => {
  it("stuck on the runway, never flew: Can't lift off, hangar only, with why", () => {
    const h = show({ kind: "stuck", flew: false }, "needs-wing");
    expect(screen.getByRole("heading").textContent).toBe("Can't lift off");
    expect(screen.getByText(/wing/i)).toBeTruthy();
    expect(button(/fly again/i)).toBeNull();
    expect(button(/take off/i)).toBeNull();
    fireEvent.click(button(/hangar/i)!);
    expect(h.onHangar).toHaveBeenCalledTimes(1);
  });

  it("stuck after flying: Stopped, with Fly again", () => {
    const h = show({ kind: "stuck", flew: true });
    expect(screen.getByRole("heading").textContent).toBe("Stopped");
    fireEvent.click(button(/fly again/i)!);
    expect(h.onFlyAgain).toHaveBeenCalledTimes(1);
    expect(button(/hangar/i)).not.toBeNull();
  });

  it("landed: Landed, with Take off and the hangar", () => {
    const h = show({ kind: "landed", where: "runway" });
    expect(screen.getByRole("heading").textContent).toBe("Landed");
    expect(button(/fly again/i)).toBeNull();
    fireEvent.click(button(/take off/i)!);
    expect(h.onTakeOff).toHaveBeenCalledTimes(1);
    expect(button(/hangar/i)).not.toBeNull();
  });

  it("landed on the sea: Take off again", () => {
    const h = show({ kind: "landed", where: "water" });
    expect(screen.getByRole("heading").textContent).toBe("Landed");
    fireEvent.click(button(/take off/i)!);
    expect(h.onTakeOff).toHaveBeenCalledTimes(1);
  });

  it("landed on the sea with no way to push off: Fly again, no Take off", () => {
    const h = show({ kind: "landed", where: "water", stranded: true });
    expect(screen.getByRole("heading").textContent).toBe("Landed");
    expect(button(/take off/i)).toBeNull();
    fireEvent.click(button(/fly again/i)!);
    expect(h.onFlyAgain).toHaveBeenCalledTimes(1);
  });

  it("landed in a field (under a parachute): Fly again, no Take off", () => {
    const h = show({ kind: "landed", where: "field" });
    expect(screen.getByRole("heading").textContent).toBe("Landed");
    expect(button(/take off/i)).toBeNull();
    fireEvent.click(button(/fly again/i)!);
    expect(h.onFlyAgain).toHaveBeenCalledTimes(1);
    expect(button(/hangar/i)).not.toBeNull();
  });

  it("a ground crash is Crashed; a water crash is Splashdown; both offer Fly again", () => {
    const ground = show({ kind: "crashed", cause: "ground" });
    expect(screen.getByRole("heading").textContent).toBe("Crashed");
    fireEvent.click(button(/fly again/i)!);
    expect(ground.onFlyAgain).toHaveBeenCalledTimes(1);
    expect(button(/hangar/i)).not.toBeNull();
  });

  it("a water crash is Splashdown", () => {
    show({ kind: "crashed", cause: "water" });
    expect(screen.getByRole("heading").textContent).toBe("Splashdown");
    expect(button(/fly again/i)).not.toBeNull();
    expect(button(/hangar/i)).not.toBeNull();
  });
});

describe("fuelColour", () => {
  it("is green, then orange under 30%, then red under 12%", () => {
    const green = fuelColour(0.8);
    const orange = fuelColour(0.29);
    const red = fuelColour(0.11);
    expect(fuelColour(0.3)).toBe(green);
    expect(fuelColour(1)).toBe(green);
    expect(orange).not.toBe(green);
    expect(fuelColour(0.12)).toBe(orange);
    expect(red).not.toBe(orange);
    expect(red).not.toBe(green);
    expect(fuelColour(0)).toBe(red);
    expect(green).toMatch(/green|emerald|#[0-9a-f]{6}/i);
  });
});
