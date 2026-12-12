import { fireEvent, render, screen, within } from "@testing-library/react";
import { createPlaybackStore } from "@/lib/shipwreck/playback";
import type { SimRunner } from "@/lib/shipwreck/sim/run";
import type { SimFrame } from "@/lib/shipwreck/sim/track";
import type { ShipStyle } from "@/lib/shipwreck/style";
import Hud from "../Hud";

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}
const runner: SimRunner = {
  advance: () => true,
  done: true,
  progress: () => 1,
  track: () => ({
    frames: [0, 600, 1200].map(frame),
    events: [],
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 1200,
  }),
};

function hud(ship: "titanic" | "triumph" = "titanic", styledSeen = false) {
  const store = createPlaybackStore({ createRunner: () => runner });
  const onStyle = jest.fn<void, [ShipStyle | null]>();
  const onStyledSeen = jest.fn();
  store.getState().setShip(ship);
  render(
    <Hud
      store={store}
      onBack={() => {}}
      runId={1}
      onStyle={onStyle}
      styledSeen={styledSeen}
      onStyledSeen={onStyledSeen}
    />
  );
  return { store, onStyle, onStyledSeen };
}

function openStudio() {
  fireEvent.click(screen.getByTestId("shipwreck-livery"));
  fireEvent.click(screen.getByTestId("shipwreck-studio-open"));
  return screen.getByTestId("shipwreck-studio");
}

describe("Make her yours (1.45)", () => {
  it("is new on the brush until the studio opens once", () => {
    const { onStyledSeen } = hud();
    expect(screen.getByTestId("shipwreck-livery-new")).toBeVisible();
    openStudio();
    expect(onStyledSeen).toHaveBeenCalledTimes(1);
  });

  it("names her live, in a letter style, a colour and BIG", () => {
    const { store, onStyle } = hud();
    openStudio();
    const input = screen.getByTestId("shipwreck-studio-name");
    expect(input).toHaveAttribute("placeholder", "TITANIC");
    fireEvent.change(input, { target: { value: "Max <3 Leo" } });
    expect(store.getState().style?.name?.text).toBe("Max 3 Leo");
    fireEvent.click(screen.getByRole("button", { name: "Letters: Fancy" }));
    fireEvent.click(
      within(screen.getByTestId("shipwreck-studio-name-colors")).getByRole(
        "button",
        { name: "Letter colour: Red" }
      )
    );
    fireEvent.click(screen.getByRole("button", { name: "BIG" }));
    expect(store.getState().style?.name).toEqual({
      text: "Max 3 Leo",
      font: "fancy",
      color: "red",
      big: true,
    });
    expect(onStyle).toHaveBeenLastCalledWith(store.getState().style);
    // The name on a strip of her hull, as typed.
    expect(
      screen.getByTestId("shipwreck-studio-name-preview")
    ).toHaveTextContent("Max 3 Leo");
  });

  it("paints her funnels and puts letters on them", () => {
    const { store } = hud();
    openStudio();
    fireEvent.click(screen.getByTestId("shipwreck-studio-tab-funnels"));
    // A colour while she wears her own pattern picks one that shows it.
    fireEvent.click(
      within(screen.getByTestId("shipwreck-studio-body-colors")).getByRole(
        "button",
        { name: "Funnel colour: Blue" }
      )
    );
    expect(store.getState().style?.funnel?.pattern).toBe("top");
    fireEvent.click(screen.getByRole("button", { name: "Pattern: Candy" }));
    fireEvent.change(screen.getByTestId("shipwreck-studio-mark"), {
      target: { value: "leo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Badge: Star" }));
    expect(store.getState().style?.funnel).toEqual({
      pattern: "candy",
      body: "blue",
      trim: "black",
      mark: { text: "LEO", shape: "star", color: "white", badge: "red" },
    });
  });

  it("Back to real puts her own back", () => {
    const { store, onStyle } = hud();
    openStudio();
    fireEvent.change(screen.getByTestId("shipwreck-studio-name"), {
      target: { value: "LEO" },
    });
    fireEvent.click(screen.getByTestId("shipwreck-studio-reset"));
    expect(store.getState().style).toBeNull();
    expect(onStyle).toHaveBeenLastCalledWith(null);
  });

  it("pauses the night while open and plays it again on Done", () => {
    const { store } = hud();
    store.getState().play();
    openStudio();
    expect(store.getState().playing).toBe(false);
    fireEvent.click(screen.getByTestId("shipwreck-studio-done"));
    expect(screen.queryByTestId("shipwreck-studio")).toBeNull();
    expect(store.getState().playing).toBe(true);
  });

  it("a whale-tail funnel gets colours only", () => {
    hud("triumph", true);
    expect(screen.queryByTestId("shipwreck-livery-new")).toBeNull();
    openStudio();
    fireEvent.click(screen.getByTestId("shipwreck-studio-tab-funnels"));
    expect(screen.queryByTestId("shipwreck-studio-patterns")).toBeNull();
    expect(screen.queryByTestId("shipwreck-studio-mark")).toBeNull();
    expect(screen.getByTestId("shipwreck-studio-body-colors")).toBeVisible();
  });
});
