import { overdriveCountdown, overdriveStatus } from "../overdrive";
import type { FactionId } from "../types";

function side(walker: number, faction: FactionId | null = "brass") {
  return { faction, walker, walkerMax: 16 };
}

function countdownAt(walker: number, faction: FactionId | null = "brass") {
  const s = side(walker, faction);
  return overdriveCountdown(
    s,
    overdriveStatus({ ...s, overdriveOff: false, overdriveUsed: false })
  );
}

describe("the Overdrive countdown", () => {
  it("counts the hull damage still to take, by the Overdrive's name", () => {
    expect(countdownAt(16)).toEqual({
      name: "Hammerfall",
      text: "Overdrive in 8 dmg",
      tone: "far",
      at: 8,
    });
    expect(countdownAt(11)?.text).toBe("Overdrive in 3 dmg");
    expect(countdownAt(11, "quiet")?.text).toBe("Overdrive in 3 dmg");
  });

  it("is muted while far and turns near within two", () => {
    expect(countdownAt(11)?.tone).toBe("far");
    expect(countdownAt(10)?.tone).toBe("near");
    expect(countdownAt(9)).toMatchObject({
      text: "Overdrive in 1 dmg",
      tone: "near",
    });
  });

  it("is gone once ready: the button or their tab says so", () => {
    expect(countdownAt(8)).toBeNull();
    expect(countdownAt(3)).toBeNull();
  });

  it("says a spent one quietly", () => {
    expect(overdriveCountdown(side(5), "used")).toMatchObject({
      text: "Overdrive used",
      tone: "used",
    });
  });

  it("says nothing with no Overdrive (no faction, or training)", () => {
    expect(countdownAt(16, null)).toBeNull();
    expect(overdriveCountdown(side(16), "off")).toBeNull();
  });

  it("never counts below one while it still waits", () => {
    expect(overdriveCountdown(side(8), "waiting")?.text).toBe(
      "Overdrive in 1 dmg"
    );
  });

  it("rounds an odd Walker's wake point down", () => {
    const odd = { faction: "overwatch" as const, walker: 15, walkerMax: 15 };
    expect(overdriveCountdown(odd, "waiting")).toMatchObject({
      text: "Overdrive in 8 dmg",
      at: 7,
    });
  });
});
