import { createDeviceVoice, guessedWord, wordAt } from "../speech";

class Line {
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onboundary: ((event: { name: string; charIndex: number }) => void) | null =
    null;
  voice: unknown = null;
  rate = 1;
  constructor(readonly text: string) {}
}

const samantha = { name: "Samantha", lang: "en-US", localService: true };
const online = {
  name: "Google US English",
  lang: "en-US",
  localService: false,
};
let voices: object[] = [];
const spoken: Line[] = [];
const synth = {
  speaking: false,
  paused: false,
  getVoices: (): object[] => voices,
  resume: jest.fn(),
  cancel: jest.fn(),
  speak: (line: Line) => spoken.push(line),
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  spoken.length = 0;
  voices = [samantha];
  synth.speaking = false;
  Object.assign(window, { speechSynthesis: synth });
  Object.assign(globalThis, { SpeechSynthesisUtterance: Line });
});
afterEach(() => jest.useRealTimers());

function begin(line: Line) {
  synth.speaking = true;
  line.onstart?.();
}

it("finishes when the voice says so", async () => {
  const said = createDeviceVoice().say("Hello there");
  begin(spoken[0]);
  spoken[0].onend?.();
  await expect(said).resolves.toBe("finished");
});

it("finishes when iOS forgets to say so", async () => {
  const said = createDeviceVoice().say("Hello there");
  begin(spoken[0]);
  synth.speaking = false;
  jest.advanceTimersByTime(1_200);
  await expect(said).resolves.toBe("finished");
  // Once to begin with, and once so that it can't talk on over the next.
  expect(synth.cancel).toHaveBeenCalledTimes(2);
});

it("gives up on a voice that never starts, and on one that never stops", async () => {
  const voice = createDeviceVoice();
  const mute = voice.say("Hello");
  jest.advanceTimersByTime(4_200);
  await expect(mute).resolves.toBe("silent");
  const endless = voice.say("Hello");
  begin(spoken[1]);
  jest.advanceTimersByTime(8_000);
  await expect(endless).resolves.toBe("finished");
});

it("settles the old line when it is hushed or talked over", async () => {
  const voice = createDeviceVoice();
  const first = voice.say("One");
  const second = voice.say("Two");
  await expect(first).resolves.toBe("stopped");
  voice.hush();
  await expect(second).resolves.toBe("stopped");
});

it("follows the words by the voice's own marks, or by the clock", () => {
  const voice = createDeviceVoice();
  const marked = jest.fn();
  void voice.say("My pet bug", marked);
  begin(spoken[0]);
  spoken[0].onboundary?.({ name: "word", charIndex: 7 });
  expect(marked).toHaveBeenLastCalledWith(2);
  jest.advanceTimersByTime(1_500);
  expect(marked).toHaveBeenLastCalledWith(2);

  const unmarked = jest.fn();
  void voice.say("My pet bug is Zip", unmarked);
  begin(spoken[1]);
  jest.advanceTimersByTime(900);
  expect(unmarked.mock.lastCall?.[0]).toBeGreaterThan(0);
});

it("is slowest where they follow the words, and never hurries", () => {
  const voice = createDeviceVoice();
  void voice.say("My pet bug", jest.fn());
  begin(spoken[0]);
  void voice.say("Hi, Robin!");
  const [followed, said] = spoken.map(({ rate }) => rate);
  expect(followed).toBeLessThan(said);
  expect(said).toBeLessThan(0.9);
});

it("counts words by the letter they are at", () => {
  expect([0, 1, 3, 6, 7].map((at) => wordAt("My pet bug", at))).toEqual([
    0, 0, 1, 1, 2,
  ]);
  expect(guessedWord("My pet bug", 99_999)).toBe(2);
});

it("only ever speaks with a voice that is on the device", async () => {
  voices = [online, samantha];
  void createDeviceVoice().say("Robin");
  expect(spoken[0].voice).toBe(samantha);
  voices = [online];
  await expect(createDeviceVoice().say("Robin")).resolves.toBe("silent");
  expect(spoken).toHaveLength(1);
});

it("waits a little for a list that comes late, and not for ever", async () => {
  voices = [];
  const said = createDeviceVoice().say("Hello");
  jest.advanceTimersByTime(500);
  expect(spoken).toHaveLength(0);
  voices = [samantha];
  jest.advanceTimersByTime(100);
  begin(spoken[0]);
  spoken[0].onend?.();
  await expect(said).resolves.toBe("finished");
  voices = [];
  const never = createDeviceVoice().say("Hello");
  jest.advanceTimersByTime(1_700);
  await expect(never).resolves.toBe("silent");
  const hushed = createDeviceVoice();
  const cut = hushed.say("Hello");
  hushed.hush();
  voices = [samantha];
  jest.advanceTimersByTime(1_000);
  await expect(cut).resolves.toBe("stopped");
  expect(spoken).toHaveLength(1);
});

it("has nothing to say without a voice", async () => {
  Reflect.deleteProperty(window, "speechSynthesis");
  await expect(createDeviceVoice().say("Hello")).resolves.toBe("silent");
});
