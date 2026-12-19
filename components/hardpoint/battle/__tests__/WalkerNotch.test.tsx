import { render, screen } from "@testing-library/react";
import { overdriveHullOf } from "@/lib/hardpoint/battle/overdrive";
import WalkerBar from "../WalkerBar";

function bar(hull: number, overdriveAt: number | null) {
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
      overdriveAt={overdriveAt}
    />
  );
}

describe("the Overdrive notch", () => {
  it("wakes at half hull, rounded down", () => {
    expect(overdriveHullOf(20)).toBe(10);
    expect(overdriveHullOf(15)).toBe(7);
  });

  it("marks where the Overdrive wakes while it waits", () => {
    bar(16, 10);
    const notch = screen.getByTestId("bar-overdrive-notch");
    expect(notch.className).toContain("w-[50%]");
    expect(screen.getByTestId("bar").getAttribute("aria-label")).toContain(
      "Overdrive at 10"
    );
  });

  it("is gone once the Overdrive is ready, used or off", () => {
    bar(9, null);
    expect(screen.queryByTestId("bar-overdrive-notch")).toBeNull();
  });
});
