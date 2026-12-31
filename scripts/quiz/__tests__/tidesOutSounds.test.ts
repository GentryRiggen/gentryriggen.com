import { everyLine } from "@/lib/tides-out/voice/said";
import {
  HUSHES,
  isKnown,
  isNoise,
  piecesOf,
  wordsIn,
} from "../tides-out-sounds";
import { hissOf } from "../voice/held";

describe("noises in the narrator's lines", () => {
  it("knows how each is said, so none is spelled out", () => {
    const odd = everyLine().flatMap((line) =>
      wordsIn(line).filter((word) => isNoise(word) && !isKnown(word))
    );
    expect(odd).toEqual([]);
  });
  it("knows a noise from a word or a name", () => {
    const line = "Shh! Brrr, Grrr. By my V12, Mr Crab, a 4x4! Hmm, wheee!";
    expect(wordsIn(line).filter(isNoise)).toEqual(["Shh", "Brrr", "Grrr"]);
  });
  it("holds a hush, and says the rest", () => {
    expect(piecesOf("The Ship Graveyard! Shh, they're sleeping.")).toEqual([
      "The Ship Graveyard!",
      HUSHES.shh,
      "they're sleeping.",
    ]);
    expect(piecesOf("No eyes? Fsh!")).toEqual(["No eyes?", HUSHES.fsh]);
    expect(piecesOf("Fresh fish!")).toEqual(["Fresh fish!"]);
  });
  it("finds the hiss after a vowel", () => {
    const [rate, vowel, hiss] = [24_000, 4800, 2400];
    const sound = Float32Array.from({ length: vowel + hiss }, (_, i) =>
      i < vowel
        ? Math.sin((2 * Math.PI * 200 * i) / rate) * 0.3
        : Math.sin((2 * Math.PI * 4000 * i) / rate + 0.5) * 0.1
    );
    expect(hissOf(sound).length).toBe(hiss);
  });
});
