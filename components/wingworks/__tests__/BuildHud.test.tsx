import { fireEvent, render, screen } from "@testing-library/react";
import type { Analysis, VerdictKind } from "@/lib/wingworks/sim/verdict";
import BuildHud from "../hangar/BuildHud";

function analysis(kind: VerdictKind, canFly = true): Analysis {
  return {
    verdict: { kind, good: kind === "ready", canFly },
    gauges: { weight: 0.5, lift: 0.4, speed: 0.6, fuel: 0.3, cargo: 0.1 },
    markers: {
      com: { x: 0, y: 0, z: 0 },
      col: null,
      thrust: [],
      liftSize: 2,
    },
  };
}

const noop = () => {};

function hud(over: Partial<Parameters<typeof BuildHud>[0]> = {}) {
  return render(
    <BuildHud
      name="Starter"
      canUndo={false}
      canRedo={false}
      mirror
      analysis={analysis("ready")}
      onUndo={noop}
      onRedo={noop}
      onToggleMirror={noop}
      sound
      onToggleSound={noop}
      onOpenPlanes={noop}
      onFly={noop}
      onZoomIn={noop}
      onZoomOut={noop}
      onResetView={noop}
      {...over}
    />
  );
}

describe("BuildHud", () => {
  it("disables Undo with an empty history and enables it with one", () => {
    const onUndo = jest.fn();
    const { rerender } = hud({ onUndo });
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toBeDisabled();
    rerender(
      <BuildHud
        name="Starter"
        canUndo
        canRedo={false}
        mirror
        analysis={analysis("ready")}
        onUndo={onUndo}
        onRedo={noop}
        onToggleMirror={noop}
        sound
        onToggleSound={noop}
        onOpenPlanes={noop}
        onFly={noop}
        onZoomIn={noop}
        onZoomOut={noop}
        onResetView={noop}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  it("shows the verdict icon and short caption for nose-heavy", () => {
    hud({ analysis: analysis("nose-heavy") });
    const chip = screen.getByTestId("verdict-chip");
    expect(chip).toHaveTextContent("Nose heavy");
    expect(chip.querySelector("svg")).not.toBeNull();
    expect(chip).toHaveAttribute("data-verdict", "nose-heavy");
  });

  it("disables Fly with an accessible reason when nothing pushes", () => {
    const onFly = jest.fn();
    hud({ analysis: analysis("no-push", false), onFly });
    const fly = screen.getByRole("button", { name: /fly/i });
    expect(fly).toBeDisabled();
    expect(fly).toHaveAccessibleDescription(/engine/i);
    fireEvent.click(fly);
    expect(onFly).not.toHaveBeenCalled();
  });

  it("disables Fly with an accessible reason when there is no fuel", () => {
    const onFly = jest.fn();
    hud({ analysis: analysis("no-fuel", false), onFly });
    const fly = screen.getByRole("button", { name: /fly/i });
    expect(fly).toBeDisabled();
    expect(fly).toHaveAccessibleDescription("Needs fuel");
    const chip = screen.getByTestId("verdict-chip");
    expect(chip).toHaveTextContent("Needs fuel");
    expect(chip.querySelector("svg")).not.toBeNull();
    fireEvent.click(fly);
    expect(onFly).not.toHaveBeenCalled();
  });

  it("lets a plane that can't lift off still try", () => {
    const onFly = jest.fn();
    hud({ analysis: analysis("needs-wing", true), onFly });
    const fly = screen.getByRole("button", { name: /fly/i });
    expect(fly).toBeEnabled();
    fireEvent.click(fly);
    expect(onFly).toHaveBeenCalledTimes(1);
  });

  it("never holds Fly back on an earlier design's answer", () => {
    const onFly = jest.fn();
    hud({ analysis: analysis("no-push", false), settling: true, onFly });
    const fly = screen.getByRole("button", { name: /fly/i });
    expect(fly).toBeEnabled();
    expect(fly).not.toHaveAccessibleDescription(/engine/i);
    const chip = screen.getByTestId("verdict-chip");
    expect(chip).toHaveAttribute("data-settling", "true");
    expect(chip).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("gauges")).toHaveAttribute(
      "data-settling",
      "true"
    );
    fireEvent.click(fly);
    expect(onFly).toHaveBeenCalledTimes(1);
  });

  it("leaves Fly on while the first answer is worked out", () => {
    hud({ analysis: null });
    expect(screen.getByRole("button", { name: /fly/i })).toBeEnabled();
  });

  it("shows a settled answer as current", () => {
    hud({ analysis: analysis("ready") });
    const chip = screen.getByTestId("verdict-chip");
    expect(chip).not.toHaveAttribute("data-settling");
    expect(chip).not.toHaveAttribute("aria-busy");
  });

  it("shows the mirror toggle's state", () => {
    hud({ mirror: false });
    expect(screen.getByRole("switch", { name: "Mirror" })).toHaveAttribute(
      "aria-checked",
      "false"
    );
  });

  it("uses no emoji", () => {
    const { container } = hud({ analysis: analysis("lopsided") });
    expect(container.textContent ?? "").not.toMatch(
      /\p{Extended_Pictographic}/u
    );
  });
});
