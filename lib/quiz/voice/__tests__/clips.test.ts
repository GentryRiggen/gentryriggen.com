import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { aloud } from "@/scripts/quiz/voice/aloud";
import { spokenLines } from "@/scripts/quiz/voice/lines";
import { folderOf, VOICE_IDS, type VoiceId } from "../cast";
import { fileName, unpack, type ClipList } from "../clips";
import { clipKey, sentencesOf, wordsOf } from "../sentences";

// Something Dunno says was added or changed? Then record it, for nothing and
// on this computer, and commit what it makes:
const DO_THIS = "Run: node scripts/quiz/run.mjs voices --check";

const root = process.cwd();
const lines = spokenLines();
const listOf = (id: VoiceId) =>
  JSON.parse(
    readFileSync(join(root, `lib/quiz/voice/${id}.json`), "utf8")
  ) as ClipList;

describe.each(VOICE_IDS)("the %s's clips", (id) => {
  const { clips, often } = listOf(id);
  const folder = join(root, "public", folderOf(id));

  it("has one for every sentence there is to say", () => {
    const missing = lines
      .filter(({ key }) => !clips[key])
      .map(({ from, text }) => `${from}: ${text}`);
    // The first few are enough to know what was changed.
    const some = missing.slice(0, 10);
    expect([missing.length, some, DO_THIS]).toEqual([0, [], DO_THIS]);
  });

  it("has the file of each, and no other", () => {
    const wanted = Object.entries(clips).map(([key, clip]) =>
      fileName(key, unpack(clip).take)
    );
    const there = existsSync(folder) ? readdirSync(folder) : [];
    const [has, needs] = [new Set(there), new Set(wanted)];
    const missing = wanted.filter((name) => !has.has(name));
    const extra = there.filter((name) => !needs.has(name));
    const unused = Object.keys(clips).length - lines.length;
    expect([missing.length, extra.length, unused, DO_THIS]).toEqual([
      0,
      0,
      0,
      DO_THIS,
    ]);
  });

  it("knows when each word starts", () => {
    for (const { key, text } of lines) {
      if (!clips[key]) continue;
      const { seconds, starts } = unpack(clips[key]);
      expect([text, starts.length]).toEqual([text, wordsOf(text).length]);
      expect(starts.at(-1)).toBeLessThan(seconds);
      expect(seconds).toBeLessThan(30);
    }
  });

  it("never says in the list what a clip says", () => {
    for (const [key, clip] of Object.entries(clips)) {
      expect(key).toMatch(/^[0-9a-z]{11}$/);
      expect(clip).toMatch(/^[0-9a-f]{5}(\.[0-9a-z]+)+$/);
    }
    expect(often.every((key) => clips[key])).toBe(true);
    expect(Object.keys(listOf(id)).sort()).toEqual(["clips", "often"]);
  });
});

it("has every sentence once, and nothing it can't read out", () => {
  expect(new Set(lines.map(({ key }) => key)).size).toBe(lines.length);
  for (const { key, text } of lines) {
    expect(sentencesOf(text)).toEqual([{ text, at: 0 }]);
    expect(clipKey(text)).toBe(key);
    expect(aloud(text)).toHaveLength(wordsOf(text).length);
  }
});
