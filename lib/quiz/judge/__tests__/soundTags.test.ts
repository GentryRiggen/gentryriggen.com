import { isNothingHeard } from "../codeJudge";
import { hasLostWords, hasUpsetSounds, withoutSoundTags } from "../soundTags";

describe("a sound tag", () => {
  it.each([
    "(crying)",
    "[crying]",
    "*screaming*",
    "[sobbing]",
    "(Baby crying)",
    "[crying, screaming]",
    "six (crying)",
    "the old (cries) submarine",
  ])("somebody should look at: %s", (said) => {
    expect(hasUpsetSounds(said)).toBe(true);
    expect(withoutSoundTags(said)).not.toMatch(/cr[iy]|scream|sob/i);
  });

  it.each([
    "(laughing)",
    "[BLANK_AUDIO]",
    "(upbeat music)",
    "(speaking in foreign language)",
    "crying",
    "",
  ])("nobody needs to look at: %j", (said) => {
    expect(hasUpsetSounds(said)).toBe(false);
  });

  it.each([
    "(he hits me and I am crying)",
    "[I'm crying]",
    "(my dad is screaming)",
    "*stop screaming*",
    "[inaudible he hits me]",
    "(a dog)",
  ])("isn't one with somebody's words in it: %s", (said) => {
    expect(withoutSoundTags(said).trim()).toBe(said.slice(1, -1));
    expect(isNothingHeard(said)).toBe(false);
    expect(hasUpsetSounds(said)).toBe(false);
  });

  it("is nothing heard when that is all there is", () => {
    for (const said of ["(crying)", "[BLANK_AUDIO] *sobbing*", "( )"]) {
      expect(isNothingHeard(said)).toBe(true);
    }
  });

  it("can say that words were lost", () => {
    expect(hasLostWords("three [inaudible]")).toBe(true);
    expect(hasLostWords("[inaudible he hits me]")).toBe(true);
    expect(hasLostWords("three (coughs)")).toBe(false);
  });
});
