import { DIVE_SITES } from "@/lib/shipwreck/dive";
import { createLightUniforms } from "@/components/shipwreck/model/materials";
import { GROWTH_LOOK, setWreckLook } from "../diveCamera";

/**
 * Her site's growth on her plating (spec R18): the Britannic's encrusting
 * crust, the Concordia's algae, nothing on a bare wreck, and none on the
 * Titanic, whose deep-sea crust is her rusticles.
 */
describe("setWreckLook's growth", () => {
  it("covers the Britannic in patches of her site's growth", () => {
    const light = createLightUniforms();
    const site = DIVE_SITES.britannic!;
    setWreckLook([light], site);
    expect(site.rusticles).toBe(false);
    expect(light.uWreckGrowthAmount.value).toBe(
      GROWTH_LOOK[site.growth].amount
    );
    expect(light.uWreckGrowthAmount.value).toBeGreaterThan(0);
    expect(light.uWreckGrowth.value.getHex()).toBe(
      GROWTH_LOOK[site.growth].color
    );
  });

  it("grows nothing where she has rusticles or a bare wreck", () => {
    const light = createLightUniforms();
    setWreckLook([light], DIVE_SITES.titanic!);
    expect(light.uWreckGrowthAmount.value).toBe(0);
    setWreckLook([light], { ...DIVE_SITES.britannic!, growth: "none" });
    expect(light.uWreckGrowthAmount.value).toBe(0);
  });

  it("puts everything back to the plain ship after the dive", () => {
    const light = createLightUniforms();
    setWreckLook([light], DIVE_SITES.britannic!);
    setWreckLook([light], null);
    expect(light.uWreck.value).toBe(0);
  });
});
