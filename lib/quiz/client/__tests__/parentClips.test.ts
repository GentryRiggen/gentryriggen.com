import { createClips } from "../parentClips";
import type { ParentReply } from "../parentApi";

const play = jest.fn(async () => {});
const pause = jest.fn();
const heard: Record<string, () => void> = {};
const ended = () => heard.ended();
const audio = {
  src: "",
  play,
  pause,
  paused: false,
  addEventListener: (type: string, listener: () => void) => {
    heard[type] = listener;
  },
  removeAttribute: jest.fn(() => {
    audio.src = "";
  }),
  load: jest.fn(),
};
const load = jest.fn();
const settle = async () => {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
};
const make = () =>
  createClips(load, () => audio as unknown as HTMLAudioElement);

beforeEach(() => {
  jest.clearAllMocks();
  audio.paused = false;
  play.mockImplementation(async () => {});
  load.mockImplementation(async (id: string) => ({
    ok: true,
    value: new Blob([id]),
  }));
  let n = 0;
  URL.createObjectURL = jest.fn(() => `blob:${(n += 1)}`);
  URL.revokeObjectURL = jest.fn();
});

it("starts something inside the tap, then plays what came", async () => {
  const clips = make();
  clips.toggle("a");
  expect(play).toHaveBeenCalledTimes(1);
  expect(audio.src).toMatch(/^data:audio/);
  await settle();
  expect(audio.src).toBe("blob:1");
  expect(clips.state()).toMatchObject({ id: "a", at: "playing" });
  ended();
  expect(clips.state().id).toBeNull();
  clips.toggle("a");
  await settle();
  expect(load).toHaveBeenCalledTimes(1);
});

it("plays only the last one tapped", async () => {
  let finish: (reply: ParentReply<Blob>) => void = () => {};
  load.mockImplementationOnce(() => new Promise((done) => (finish = done)));
  const clips = make();
  clips.toggle("slow");
  clips.toggle("b");
  await settle();
  finish({ ok: true, value: new Blob() });
  await settle();
  expect(clips.state()).toMatchObject({ id: "b", at: "playing" });
});

it("remembers what is gone, and says when it wouldn't play", async () => {
  const clips = make();
  load.mockResolvedValueOnce({ ok: false, why: "gone" });
  clips.toggle("old");
  await settle();
  expect(clips.state()).toMatchObject({ id: null, gone: ["old"] });
  load.mockResolvedValueOnce({ ok: false, why: "offline" });
  clips.toggle("a");
  await settle();
  expect(clips.state()).toMatchObject({ id: "a", at: "trouble" });
});

it("doesn't say why when one just isn't there", async () => {
  const clips = make();
  load.mockResolvedValueOnce({ ok: false, why: "not_found" });
  clips.toggle("a");
  await settle();
  expect(clips.state()).toMatchObject({ id: null, gone: [], missing: ["a"] });
});

it("gives the button back when something else stops it", async () => {
  const clips = make();
  clips.toggle("a");
  // Our own stop, told late: it is on its way, not over.
  audio.paused = true;
  heard.pause();
  expect(clips.state().at).toBe("loading");
  audio.paused = false;
  await settle();
  heard.pause();
  expect(clips.state()).toMatchObject({ id: "a", at: "playing" });
  audio.paused = true;
  heard.pause();
  expect(clips.state().id).toBeNull();
  audio.paused = false;
  clips.toggle("a");
  await settle();
  heard.error();
  expect(clips.state()).toMatchObject({ id: "a", at: "trouble" });
  clips.toggle("a");
  await settle();
  expect(clips.state().at).toBe("playing");
});

it("lets go of one that has left the screen, on or not", async () => {
  const clips = make();
  clips.toggle("a");
  await settle();
  clips.forget("a");
  expect(clips.state().id).toBeNull();
  expect(audio.src).toBe("");
  expect(audio.load).toHaveBeenCalled();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1");
  // One that is still on its way is never made.
  clips.toggle("b");
  clips.forget("b");
  await settle();
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
});

it("waits for one more tap when the phone wants one", async () => {
  play.mockImplementation(async () => {
    throw Object.assign(new Error(), { name: "NotAllowedError" });
  });
  const clips = make();
  clips.toggle("a");
  await settle();
  expect(clips.state()).toMatchObject({ id: "a", at: "ready" });
  play.mockImplementation(async () => {});
  clips.toggle("a");
  await settle();
  expect(clips.state().at).toBe("playing");
});

it("forgets every recording at the end", async () => {
  const clips = make();
  clips.toggle("a");
  await settle();
  clips.dispose();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1");
  expect(pause).toHaveBeenCalled();
});
