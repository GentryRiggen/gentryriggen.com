import { clipsFor, fileName, pack, unpack } from "../clips";
import { clipKey, sentencesOf, wordsOf } from "../sentences";

const cut = (text: string) => sentencesOf(text).map((one) => one.text);

it("cuts a text into its sentences, and knows where each begins", () => {
  expect(sentencesOf("Hmm, not quite. Why  did it\nbark? Look again")).toEqual([
    { text: "Hmm, not quite.", at: 0 },
    { text: "Why did it bark?", at: 3 },
    { text: "Look again", at: 7 },
  ]);
  expect(sentencesOf("  ")).toEqual([]);
});

it("doesn't cut where a sentence goes on", () => {
  expect(cut("Mr. Bell woke up. Mrs. Bell slept.")).toEqual([
    "Mr. Bell woke up.",
    "Mrs. Bell slept.",
  ]);
  expect(cut("“Stop!” said Max. “Go!”")).toEqual([
    '"Stop!" said Max.',
    '"Go!"',
  ]);
  expect(cut("It costs $2.50 at 3:45.")).toHaveLength(1);
});

it("cuts two texts said together where it cuts each alone", () => {
  const [lead, say] = ["You’re close… Look again!", "What is 3 + 4?"];
  expect(cut(`${lead} ${say}`)).toEqual([...cut(lead), ...cut(say)]);
});

it("counts words as the screen does", () => {
  const text = "“Oh no!” It’s  3 o’clock — run! Go.";
  const parts = sentencesOf(text);
  expect(parts.flatMap((one) => wordsOf(one.text))).toHaveLength(
    wordsOf(text).length
  );
});

it("finds a sentence however its quotes were typed", () => {
  const [curly, straight] = ["“It’s big…”", '"It\'s big..."'].map(
    (text) => sentencesOf(text)[0].text
  );
  expect(clipKey(curly)).toBe(clipKey(straight));
  expect(clipKey("Yes.")).toMatch(/^[0-9a-z]{11}$/);
  expect(clipKey("Yes.")).not.toBe(clipKey("Yes!"));
});

it("packs a clip's times, and gets them back", () => {
  const { take, seconds, starts } = unpack(
    pack("0a1b2", 2.413, [0.03, 0.31, 1.9])
  );
  expect(take).toBe("0a1b2");
  expect(seconds).toBeGreaterThanOrEqual(2.413);
  expect(seconds).toBeCloseTo(2.42);
  [0.03, 0.31, 1.9].forEach((time, i) =>
    expect(Math.abs(starts[i] - time)).toBeLessThanOrEqual(0.011)
  );
});

it("has all of a text's clips, or none", () => {
  const list = {
    often: [],
    clips: {
      [clipKey("One two.")]: pack("aaaaa", 1, [0, 0.5]),
      [clipKey("Three.")]: pack("bbbbb", 1, [0]),
    },
  };
  expect(clipsFor("One two. Three.", list, "woman")).toEqual([
    expect.objectContaining({
      file: `/dunno-voice/v1/af_heart/${fileName(clipKey("One two."), "aaaaa")}`,
      at: 0,
    }),
    expect.objectContaining({ at: 2 }),
  ]);
  expect(clipsFor("One two. Four.", list, "woman")).toBeNull();
  expect(clipsFor("", list, "woman")).toBeNull();
});
