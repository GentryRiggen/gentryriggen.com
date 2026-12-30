import {
  bucketClips,
  inTime,
  memoryClips,
  removeAll,
  type Clips,
} from "../src/clips";

/** As much of a bucket as we use, with pages, and a way to make it hang. */
function fakeBucket() {
  const files = new Map<string, Buffer>();
  const calls: { name: string; options: unknown }[] = [];
  const bucket = {
    file: (path: string) => ({
      async save(wav: Buffer, options: unknown) {
        calls.push({ name: "save", options });
        files.set(path, wav);
      },
      async download() {
        const wav = files.get(path);
        if (!wav)
          throw Object.assign(new Error("No such object"), { code: 404 });
        return [wav];
      },
      async delete(options: { ignoreNotFound?: boolean }) {
        if (!files.delete(path) && !options.ignoreNotFound) {
          throw Object.assign(new Error("No such object"), { code: 404 });
        }
      },
    }),
    async getFiles(options: {
      prefix: string;
      maxResults: number;
      autoPaginate: boolean;
    }) {
      calls.push({ name: "getFiles", options });
      const all = Array.from(files.keys())
        .filter((name) => name.startsWith(options.prefix))
        .map((name) => ({ name }));
      return [options.autoPaginate ? all : all.slice(0, options.maxResults)];
    },
  };
  return { files, calls, bucket };
}
type Bucket = Parameters<typeof bucketClips>[0];

describe("the bucket", () => {
  it("keeps, plays and forgets a recording", async () => {
    const { bucket, files, calls } = fakeBucket();
    const clips = bucketClips(bucket as unknown as Bucket);
    await clips.save("home/kid/round/a.wav", Buffer.from("sound"));
    expect(calls[0].options).toEqual({
      contentType: "audio/wav",
      resumable: false,
      metadata: { cacheControl: "private, no-store" },
    });
    expect(await clips.read("home/kid/round/a.wav")).toEqual(
      Buffer.from("sound")
    );
    await clips.remove("home/kid/round/a.wav");
    expect(files.size).toBe(0);
    await clips.remove("home/kid/round/a.wav");
    expect(await clips.read("home/kid/round/a.wav")).toBeNull();
  });

  it("says so when it fails, which isn't the same as nothing there", async () => {
    const { bucket } = fakeBucket();
    const broken = {
      ...bucket,
      file: () => ({
        download: async () => {
          throw Object.assign(new Error("no"), { code: 503 });
        },
      }),
    };
    const clips = bucketClips(broken as unknown as Bucket);
    await expect(clips.read("x")).rejects.toMatchObject({ code: 503 });
  });

  it("removes everything under a prefix, page by page, and no more", async () => {
    const { bucket, files, calls } = fakeBucket();
    for (let i = 0; i < 120; i += 1) {
      files.set(`home/kid/round/${i}.wav`, Buffer.alloc(1));
    }
    files.set("home/kid2/round/1.wav", Buffer.alloc(1));
    await removeAll(bucketClips(bucket as unknown as Bucket), "home/kid/");
    expect(Array.from(files.keys())).toEqual(["home/kid2/round/1.wav"]);
    expect(calls.length).toBeGreaterThan(2);
  });
});

describe("a slow bucket", () => {
  const never = () => new Promise<never>(() => undefined);

  it("keeps nobody waiting, whatever is asked of it", async () => {
    const slow: Clips = {
      save: never,
      read: never,
      remove: never,
      list: never,
    };
    const clips = inTime(slow, 30);
    for (const call of [
      () => clips.save("a", Buffer.alloc(1)),
      () => clips.read("a"),
      () => clips.remove("a"),
      () => clips.list("a"),
    ]) {
      await expect(call()).rejects.toThrow("late");
    }
  });

  it("doesn't keep a recording that arrives too late", async () => {
    const memory = memoryClips();
    let arrive!: () => void;
    const arrived = new Promise<void>((resolve) => (arrive = resolve));
    const clips = inTime(
      {
        ...memory,
        save: async (path, wav) => {
          await arrived;
          await memory.save(path, wav);
        },
      },
      30
    );
    await expect(clips.save("a", Buffer.alloc(1))).rejects.toThrow("late");
    arrive();
    await new Promise((r) => setTimeout(r, 20));
    expect(await memory.list("")).toEqual([]);
  });
});
