import fs from "fs";
import path from "path";
import { COMMANDER_IDS } from "../../commander/commanders";
import { COMMANDER_VOICES } from "../../commander/commanderLines";
import { clipFor } from "../clips";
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
    const files = COMMANDER_IDS.flatMap((id) =>
      fs
        .readdirSync(path.join(DIR, id))
        .map((f) => `/hardpoint/voice/${id}/${f}`)
    );
    expect(files.sort()).toEqual(lines.map((l) => l.file).sort());
  });

  it("stays small enough to load as a battle starts", () => {
    for (const id of COMMANDER_IDS) {
      const bytes = battleSpeech(id, 1).reduce(
        (sum, text) =>
          sum + fs.statSync(path.join(PUBLIC, clipFor(id, text)!.file)).size,
        0
      );
      expect(bytes).toBeLessThan(500_000);
    }
  });

  it("says nothing for an edited line, or someone else's", () => {
    const [line] = COMMANDER_VOICES.brix.lines.intro;
    expect(clipFor("brix", line)).not.toBeNull();
    expect(clipFor("brix", `${line}!`)).toBeNull();
    expect(clipFor("rook", line)).toBeNull();
  });
});
