import { render, screen } from "@testing-library/react";
import {
  overdriveCountdown,
  overdriveHullOf,
  type OverdriveStatus,
} from "@/lib/hardpoint/battle/overdrive";
import WalkerBar from "../WalkerBar";

function bar(hull: number, status: OverdriveStatus) {
  return render(
    <WalkerBar
      label="Old Thunder"
      hull={hull}
      max={20}
      isEnemy={false}
      isTarget={false}
      preview={null}
      fx={[]}
      onTap={() => {}}
      placeRef={() => {}}
      testId="bar"
      countdown={overdriveCountdown(
        { faction: "brass", walker: hull, walkerMax: 20 },
        status
      )}
    />
  );
}

describe("the Overdrive notch", () => {
  it("wakes at half hull, rounded down", () => {
    expect(overdriveHullOf(20)).toBe(10);
    expect(overdriveHullOf(15)).toBe(7);
  });

  it("marks where the Overdrive wakes while it waits", () => {
    bar(16, "waiting");
    const notch = screen.getByTestId("bar-overdrive-notch");
    expect(notch.className).toContain("w-[50%]");
    expect(screen.getByTestId("bar").getAttribute("aria-label")).toContain(
      "Hammerfall: Overdrive in 6 dmg (wakes at 10 hull)"
    );
  });

  it("is gone once the Overdrive is ready, used or off", () => {
    bar(9, "ready");
    expect(screen.queryByTestId("bar-overdrive-notch")).toBeNull();
  });
});

describe("the Overdrive countdown", () => {
  it("says how much more damage wakes it, muted while far", () => {
    bar(16, "waiting");
    const count = screen.getByTestId("bar-overdrive-count");
    expect(count.textContent).toBe("Overdrive in 6 dmg");
    expect(count.getAttribute("data-tone")).toBe("far");
    expect(count.className).toContain("text-[#a9b4c2]");
  });

  it("wears its side's neon within two, and never moves or glows", () => {
    bar(12, "waiting");
    const count = screen.getByTestId("bar-overdrive-count");
    expect(count.textContent).toBe("Overdrive in 2 dmg");
    expect(count.className).toContain("--hp-neon");
    expect(count.className).not.toMatch(/animate|hp-pulse|shadow|glow/);
  });

  it("says a spent one quietly, with no notch", () => {
    bar(5, "used");
    expect(screen.getByTestId("bar-overdrive-count").textContent).toBe(
      "Overdrive used"
    );
    expect(screen.queryByTestId("bar-overdrive-notch")).toBeNull();
  });

  it("is gone once ready or with no Overdrive", () => {
    bar(10, "ready");
    expect(screen.queryByTestId("bar-overdrive-count")).toBeNull();
    bar(16, "off");
    expect(screen.queryByTestId("bar-overdrive-count")).toBeNull();
  });
});
