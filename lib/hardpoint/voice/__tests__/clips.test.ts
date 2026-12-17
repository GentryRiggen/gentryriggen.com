import fs from "fs";
import path from "path";
import { COMMANDER_IDS } from "../../commander/commanders";
import { COSTAR_IDS } from "../../costar/costars";
import { COMMANDER_VOICES } from "../../commander/commanderLines";
import { clipFor, wordsOf } from "../clips";
import { spokenLines } from "../script";
import { battleSpeech } from "../spoken";

const PUBLIC = path.join(process.cwd(), "public");
const DIR = path.join(PUBLIC, "hardpoint/voice");

/** Failing? Run `npm run voices:hardpoint` and commit what it makes. */
describe("the commanders' clips", () => {
  const lines = spokenLines();

  it("has one for every spoken line, with exactly these words", () => {
    const silent = lines.filter(({ id, text, file }) => {
      const clip = clipFor(id, text);
      return clip?.file !== file || !fs.existsSync(path.join(PUBLIC, file));
    });
    expect(silent.map((l) => `${l.id}: ${l.text}`)).toEqual([]);
  });

  it("has no clip a line doesn't use", () => {
    const files = [...COMMANDER_IDS, ...COSTAR_IDS].flatMap((id) =>
      fs
        .readdirSync(path.join(DIR, id))
        .map((f) => `/hardpoint/voice/${id}/${f}`)
    );
    expect(files.sort()).toEqual(lines.map((l) => l.file).sort());
  });

  it("stays small enough to load as a battle starts", () => {
    for (const id of COMMANDER_IDS) {
      const bytes = battleSpeech(id, {}).reduce(
        (sum, text) =>
          sum + fs.statSync(path.join(PUBLIC, clipFor(id, text)!.file)).size,
        0
      );
      expect(bytes).toBeLessThan(1_500_000);
    }
  });

  it("times every word, in order, inside the clip", () => {
    const off = lines.filter(({ id, text }) => {
      const { starts, seconds } = clipFor(id, text)!;
      return (
        starts.length !== wordsOf(text).length ||
        starts.some((s, i) => s < (starts[i - 1] ?? 0) || s > seconds)
      );
    });
    expect(off.map((l) => `${l.id}: ${l.text}`)).toEqual([]);
  });

  it("says nothing for an edited line, or someone else's", () => {
    const [line] = COMMANDER_VOICES.brix.lines.intro;
    expect(clipFor("brix", line)).not.toBeNull();
    expect(clipFor("brix", `${line}!`)).toBeNull();
    expect(clipFor("rook", line)).toBeNull();
  });
});
