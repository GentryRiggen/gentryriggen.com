import { overdriveReadyBanner } from "../fx";

describe("overdriveReadyBanner", () => {
  it("says where yours is", () => {
    expect(overdriveReadyBanner(1, "player", "Redline")).toMatchObject({
      text: "Your Overdrive is ready",
      sub: "Tap Overdrive by End turn",
      tone: "player",
      isOverdrive: true,
    });
  });

  it("names theirs, with nothing to tap", () => {
    const banner = overdriveReadyBanner(2, "enemy", "Hammerfall");
    expect(banner.text).toBe("Their Hammerfall is ready");
    expect(banner.sub).toBeUndefined();
  });
});
