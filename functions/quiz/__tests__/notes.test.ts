import { home, KID, newBench, READER, wav } from "./support";

const t = newBench();
const PATH = "/parent/notes";

const note = (change: object = {}) => ({
  text: "It didn't hear me say seven",
  kind: "hearing",
  about: {
    screen: "round",
    kidId: KID,
    questionId: "add-subtract-1-001",
    stage: "ask",
    say: "How many?",
    last: null,
    version: "1.2.0",
    width: 744,
    height: 1133,
    browser: "Safari",
  },
  ...change,
});
const add = async (change?: object): Promise<string> =>
  (await t.bench.parent("POST", PATH, note(change))).body.id;
const list = async () => (await t.bench.parent("GET", PATH)).body.notes;
const sendClip = (id: string, sound: Buffer) =>
  t.bench.call("POST", `${PATH}/${id}/clip`, {
    token: "header.admin.signature",
    wav: sound,
  });

describe("what the parent has to say", () => {
  it("is kept as it was written, newest first", async () => {
    const first = await add();
    t.bench.pass(1000);
    const second = await add({ text: "  Too long  ", kind: null });
    expect(await list()).toEqual([
      expect.objectContaining({ id: second, text: "Too long", kind: null }),
      { ...note(), id: first, at: t.bench.time - 1000, hasClip: false },
    ]);
  });

  it("keeps the sound with it, for the reader too, until it is deleted", async () => {
    const id = await add();
    const sound = wav(1);
    expect((await sendClip(id, sound)).status).toBe(200);
    expect((await list())[0].hasClip).toBe(true);
    const heard = await t.bench.call("GET", `${PATH}/${id}/clip`, {
      token: READER,
    });
    expect(heard.body).toEqual(sound);
    await t.bench.parent("DELETE", `${PATH}/${id}`);
    expect(await list()).toEqual([]);
    expect(t.bench.clips.files.size).toBe(0);
  });

  it("refuses what isn't a note, or isn't a recording", async () => {
    expect(
      (await t.bench.parent("POST", PATH, note({ text: " " }))).status
    ).toBe(400);
    expect((await sendClip(await add(), Buffer.from("no"))).status).toBe(400);
    expect((await sendClip("nobody", wav(1))).status).toBe(404);
    expect((await home.notes.get()).size).toBe(1);
  });
});
