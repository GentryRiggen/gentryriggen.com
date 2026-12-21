import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { layout } from "@/lib/wingworks/build/layout";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { cleverKinds } from "@/lib/wingworks/sim/clever";
import { createFlight, step } from "@/lib/wingworks/sim/flight";
import type { CleverKind } from "@/lib/wingworks/parts/catalog";
import { HOME } from "@/lib/wingworks/world/home";
import {
  buildPlane,
  GEAR,
  NOSE_PROP,
  TAIL,
  WINGS,
} from "@/lib/wingworks/starter";
import {
  balloonPlane,
  boosterPlane,
  floatPlane,
  testPlane,
} from "@/lib/wingworks/__tests__/fixtures";
import CleverButtons from "../flight/CleverButtons";
import { cleverView } from "../flight/cleverView";

const kindsOf = (d: PlaneDesign) => cleverKinds(layout(d.parts));

/** Balloons and boosters in mirrored pairs, and a parachute. */
function everythingPlane(): PlaneDesign {
  return buildPlane("all", "All", 1, [
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "balloon", on: "wing", socket: "tip", mirror: true },
    { part: "booster", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    { part: "parachute", on: "cockpit", socket: "top" },
  ]);
}

/** The buttons wired to a real flight, as the flying screen wires them. */
function Flying({ design }: { design: PlaneDesign }) {
  const [sim] = useState(() => createFlight(design, HOME));
  const [view, setView] = useState(() => cleverView(sim));
  const press = (kind: CleverKind) => {
    step(sim, { pitch: 0, roll: 0, actions: [kind] }, HOME);
    setView(cleverView(sim));
  };
  return (
    <CleverButtons
      kinds={cleverKinds(sim.parts)}
      state={view}
      onPress={press}
    />
  );
}

const clever = () => screen.queryAllByRole("button");

describe("CleverButtons", () => {
  it("a plane with no clever parts shows no buttons", () => {
    const { container } = render(
      <CleverButtons
        kinds={kindsOf(testPlane())}
        state={cleverView(createFlight(testPlane(), HOME))}
        onPress={() => {}}
      />
    );
    expect(clever()).toHaveLength(0);
    expect(container.querySelector("[data-clever]")).toBeNull();
  });

  it("one button per clever kind, twins share it", () => {
    expect(
      ["balloon", "booster"].every((k) =>
        kindsOf(everythingPlane()).includes(k as CleverKind)
      )
    ).toBe(true);
    render(<Flying design={everythingPlane()} />);
    expect(clever().map((b) => b.getAttribute("data-kind"))).toEqual([
      "balloon",
      "booster",
      "parachute",
    ]);
  });

  it("floats work by themselves: no button", () => {
    expect(kindsOf(floatPlane())).toContain("floats");
    render(<Flying design={floatPlane()} />);
    expect(clever()).toHaveLength(0);
  });

  it("the booster button greys out after it is pressed", () => {
    render(<Flying design={boosterPlane()} />);
    const booster = screen.getByRole("button", { name: /booster/i });
    expect(booster).not.toHaveAttribute("data-spent");
    fireEvent.pointerDown(booster);
    expect(booster).toHaveAttribute("data-spent", "true");
    expect(booster).toHaveAttribute("aria-disabled", "true");
  });

  it("the balloon button shows full, then empty once let down", () => {
    render(<Flying design={balloonPlane()} />);
    const balloon = screen.getByRole("button", { name: /balloon/i });
    expect(balloon).toHaveAttribute("data-full", "true");
    fireEvent.pointerDown(balloon);
    expect(balloon).toHaveAttribute("data-full", "false");
    expect(balloon).not.toHaveAttribute("data-spent");
  });

  it("keys 1, 2 and 3 press the buttons in order", () => {
    const onPress = jest.fn();
    const plane = everythingPlane();
    const sim = createFlight(plane, HOME);
    sim.airborneOnce = true;
    render(
      <CleverButtons
        kinds={kindsOf(plane)}
        state={cleverView(sim)}
        onPress={onPress}
      />
    );
    for (const key of ["1", "2", "3", "4"])
      act(() => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key }));
      });
    expect(onPress.mock.calls.map((c) => c[0])).toEqual([
      "balloon",
      "booster",
      "parachute",
    ]);
  });

  it("a held key presses once", () => {
    const onPress = jest.fn();
    render(
      <CleverButtons
        kinds={["booster"]}
        state={cleverView(createFlight(boosterPlane(), HOME))}
        onPress={onPress}
      />
    );
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "1", repeat: true })
      );
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("Enter held down on a focused button presses once, not on every repeat", () => {
    const onPress = jest.fn();
    render(
      <CleverButtons
        kinds={["balloon"]}
        state={cleverView(createFlight(balloonPlane(), HOME))}
        onPress={onPress}
      />
    );
    const b = screen.getByRole("button");
    // The browser clicks (detail 0) on each Enter keydown, repeats too.
    fireEvent.keyDown(b, { key: "Enter" });
    fireEvent.click(b, { detail: 0 });
    expect(onPress).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 3; i++) {
      fireEvent.keyDown(b, { key: "Enter", repeat: true });
      fireEvent.click(b, { detail: 0 });
    }
    expect(onPress).toHaveBeenCalledTimes(1);
    fireEvent.keyUp(b, { key: "Enter" });
    fireEvent.keyDown(b, { key: "Enter" });
    fireEvent.click(b, { detail: 0 });
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it("the parachute button is grey until the plane has flown", () => {
    const onPress = jest.fn();
    const plane = everythingPlane();
    const sim = createFlight(plane, HOME);
    const { rerender } = render(
      <CleverButtons
        kinds={kindsOf(plane)}
        state={cleverView(sim)}
        onPress={onPress}
      />
    );
    const chute = screen.getByRole("button", { name: /parachute/i });
    expect(chute).toHaveAttribute("data-waiting", "true");
    expect(chute).not.toHaveAttribute("data-spent");
    expect(chute).toHaveAttribute("aria-disabled", "true");
    expect(chute.className).toContain("opacity-60");
    fireEvent.pointerDown(chute);
    fireEvent.click(chute, { detail: 0 });
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
    });
    expect(onPress).not.toHaveBeenCalled();

    sim.airborneOnce = true;
    rerender(
      <CleverButtons
        kinds={kindsOf(plane)}
        state={cleverView(sim)}
        onPress={onPress}
      />
    );
    expect(chute).not.toHaveAttribute("data-waiting");
    expect(chute).not.toHaveAttribute("aria-disabled");
    fireEvent.pointerDown(chute);
    expect(onPress).toHaveBeenCalledWith("parachute");
  });
});
