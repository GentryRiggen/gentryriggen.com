import { aloud, numberWords } from "../voice/aloud";
import {
  finished,
  LOUDNESS,
  loudness,
  packed,
  peak,
  voiced,
} from "../voice/audio";
import { readingOf, type Reader } from "../voice/sounds";

const said = (text: string) =>
  aloud(text)
    .flatMap(({ words }) => words)
    .join(" ");

describe("what is written, said", () => {
  it.each([
    ["7 + 5 = 12", "seven plus five equals twelve"],
    ["12-5=7", "twelve minus five equals seven"],
    ["6 × 4", "six times four"],
    ["20 ÷ 5", "twenty divided by five"],
    ["It is 3:45, not 3:05.", "It is three forty five not three oh five"],
    ["at 3:00", "at three o'clock"],
    ["$2.50", "two dollars and fifty cents"],
    ["$1", "one dollar"],
    ["$0.25", "twenty five cents"],
    ["1¢", "one cent"],
    ["1/2 or 3/4", "one half or three fourths"],
    ["1,250", "one thousand two hundred fifty"],
    ["3.05", "three point zero five"],
    ["The cat ___ home.", "The cat blank home"],
    ["Is 5 < 8?", "Is five is less than eight"],
    ["Is it 8 a.m., or 8 p.m.?", "Is it eight A M or eight P M"],
    ["two 9s, 6s and 20s", "two nines sixes and twenties"],
    ["a well-known dog", "a well-known dog"],
  ])("reads %s as %s", (text, words) => {
    expect(said(text)).toBe(words);
  });

  it("keeps one entry for each written word, a dash too", () => {
    expect(aloud("Wait — $2.50 is “a lot”!")).toEqual([
      { words: ["Wait"], before: "", after: "" },
      { words: [], before: "", after: "—" },
      {
        words: "two dollars and fifty cents".split(" "),
        before: "",
        after: "",
      },
      { words: ["is"], before: "", after: "" },
      { words: ["a"], before: "“", after: "" },
      { words: ["lot"], before: "", after: "”!" },
    ]);
  });

  it("doesn't stop for good after a.m.", () => {
    const marks = (text: string) => aloud(text).map(({ after }) => after);
    expect(marks("8 a.m. is early.")).toEqual(["", "", "", "."]);
    expect(marks("It is 8 a.m., or 8 p.m.")).toEqual([
      "",
      "",
      "",
      ",",
      "",
      "",
      ".",
    ]);
    expect(marks("Is it 8 p.m.?")).toEqual(["", "", "", "?"]);
  });

  it("stops at a number nobody taught it", () => {
    expect(() => aloud("The 5th of May")).toThrow('How is "5th" said?');
    expect(numberWords(110)).toBe("one hundred ten");
  });
});

describe("the sounds", () => {
  const reader = (isBritish = false): Reader => ({
    isBritish,
    dictionaries: [
      {
        look: "lˈʊk",
        for: "fɔɹ",
        S: "ˌɛs",
        H: "ˌAʧ",
        and: "ænd",
        dog: "dˈɔɡ",
        read: { DEFAULT: "ɹˈid", VBD: "ɹˈɛd" },
        I: "ˌI",
        have: "hæv",
        it: "ɪt",
      },
    ],
    guess: async () => "ɡˈɛs",
  });

  it("says letters by their names, with room between them", async () => {
    const { sounds } = await readingOf("Look for S and H.", reader());
    expect(sounds).toBe("lˈʊk fɔɹ ˈɛs, ænd ˈAʧ.");
  });

  it("tells red from reed", async () => {
    expect((await readingOf("I have read it.", reader())).sounds).toContain(
      "ɹˈɛd"
    );
    expect((await readingOf("Read it.", reader())).sounds).toContain("ɹˈid");
    expect(
      (await readingOf("I read for 35 minutes.", reader())).sounds
    ).toContain("ɹˈɛd");
  });

  it("knows where each written word begins, and which it guessed", async () => {
    const { sounds, starts, unsure } = await readingOf(
      "Look, dogs blorp!",
      reader()
    );
    expect(starts.map((at) => sounds.slice(at, at + 2))).toEqual([
      "lˈ",
      "dˈ",
      "ɡˈ",
    ]);
    expect(sounds).toBe("lˈʊk, dˈɔɡz ɡˈɛs!");
    expect(unsure).toEqual(["blorp"]);
  });

  it("knows his own name", async () => {
    expect((await readingOf("Dunno", reader())).sounds).toBe("dˌʌnˈO.");
    expect((await readingOf("Dunno", reader(true))).sounds).toBe("dˈʌnˌQ.");
  });
});

describe("a clip", () => {
  const RATE = 24_000;
  /** Half a second of quiet, a second of a tone, and quiet again. */
  const tone = (level: number) =>
    Float32Array.from({ length: RATE * 2 }, (_, i) =>
      i < RATE / 2 || i >= RATE * 1.5
        ? 0
        : level * Math.sin((2 * Math.PI * 300 * i) / RATE)
    );

  it("loses its quiet ends", () => {
    const [from, to] = voiced(tone(0.3), RATE);
    expect(from / RATE).toBeCloseTo(0.5, 1);
    expect(to / RATE).toBeCloseTo(1.5, 1);
    const clip = finished(tone(0.3), RATE);
    expect(clip.from).toBeCloseTo(0.47, 1);
    expect(clip.samples.length / RATE).toBeCloseTo(1.09, 1);
  });

  it("keeps the soft end of a word", () => {
    // An F, 40 dB under the vowels.
    const samples = tone(0.3).map((each, i) =>
      i >= RATE * 1.5 && i < RATE * 1.8 ? 0.003 * Math.sin(i) : each
    );
    const clip = finished(samples, RATE);
    expect(clip.samples.length / RATE).toBeCloseTo(1.39, 1);
  });

  it("is as loud as every other, and never crackles", () => {
    for (const level of [0.02, 0.3, 0.9]) {
      const { samples } = finished(tone(level), RATE);
      expect(Math.abs(loudness(samples, RATE) - LOUDNESS)).toBeLessThan(0.3);
      expect(peak(samples)).toBeLessThanOrEqual(0.85);
    }
  });

  it("is packed without the empty room, its sound still found", () => {
    const box = (type: string, body: Buffer) => {
      const head = Buffer.alloc(8);
      head.writeUInt32BE(8 + body.length);
      head.write(type, 4, "latin1");
      return Buffer.concat([head, body]);
    };
    // stco: its version, how many, and where the sound begins.
    const table = Buffer.alloc(12);
    table.writeUInt32BE(1, 4);
    const sound = Buffer.from("sound");
    const make = () =>
      Buffer.concat([
        box("ftyp", Buffer.alloc(4)),
        box("moov", box("stco", table)),
        box("free", Buffer.alloc(100)),
        box("mdat", sound),
      ]);
    table.writeUInt32BE(make().indexOf(sound), 8);
    const small = packed(make());
    expect(small.length).toBe(make().length - 108);
    const at = small.readUInt32BE(small.indexOf("stco") + 12);
    expect(small.subarray(at, at + 5).toString()).toBe("sound");
  });
});
