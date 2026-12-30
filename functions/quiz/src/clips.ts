import type { Storage } from "firebase-admin/storage";
import { CLIP_MS } from "./budget";
import type { App } from "./db";
import { within } from "./within";

type Bucket = Pick<ReturnType<Storage["bucket"]>, "file" | "getFiles">;

/** Recordings are refused after this, whatever the bucket has got round to. */
export const CLIP_DAYS = 30;

/** Where recordings are kept. Paths are familyId/kidId/roundId/name.wav. */
export interface Clips {
  save(path: string, wav: Buffer): Promise<void>;
  /** null: it isn't there. */
  read(path: string): Promise<Buffer | null>;
  /** Fine when it is already gone. */
  remove(path: string): Promise<void>;
  /** The paths of some that start so. None when there are no more. */
  list(prefix: string): Promise<string[]>;
}

/** How many are listed, and deleted at the same time. */
const SOME = 50;

export function bucketClips(bucket: Bucket): Clips {
  return {
    async save(path, wav) {
      await bucket.file(path).save(wav, {
        contentType: "audio/wav",
        resumable: false,
        metadata: { cacheControl: "private, no-store" },
      });
    },
    async read(path) {
      try {
        const [wav] = await bucket.file(path).download();
        return wav;
      } catch (error) {
        if ((error as { code?: unknown }).code === 404) return null;
        throw error;
      }
    },
    async remove(path) {
      await bucket.file(path).delete({ ignoreNotFound: true });
    },
    async list(prefix) {
      const [files] = await bucket.getFiles({
        prefix,
        maxResults: SOME,
        autoPaginate: false,
      });
      return files.map((file) => file.name);
    },
  };
}

/** For running at home: nothing here ever reaches a bucket. */
export function memoryClips(): Clips {
  const files = new Map<string, Buffer>();
  return {
    save: async (path, wav) => void files.set(path, wav),
    read: async (path) => files.get(path) ?? null,
    remove: async (path) => void files.delete(path),
    list: async (prefix) =>
      Array.from(files.keys()).filter((path) => path.startsWith(prefix)),
  };
}

/** The same, but no call keeps anybody waiting for longer than this. */
export const inTime = (clips: Clips, ms = CLIP_MS): Clips => ({
  async save(path, wav) {
    const saving = clips.save(path, wav);
    try {
      await within(ms, saving);
    } catch (error) {
      // It may still arrive. Nothing would point at it.
      saving.then(() => clips.remove(path)).catch(() => undefined);
      throw error;
    }
  },
  read: (path) => within(ms, clips.read(path)),
  remove: (path) => within(ms, clips.remove(path)),
  list: (prefix) => within(ms, clips.list(prefix)),
});

export async function removeAll(clips: Clips, prefix: string) {
  for (;;) {
    const paths = await clips.list(prefix);
    if (paths.length === 0) return;
    await Promise.all(paths.map((path) => clips.remove(path)));
  }
}

/** Removes one that nothing points at. Never waited for: no child should. */
export function forget(app: App, path: string | null | undefined) {
  if (!path) return;
  app.clips.remove(path).catch(() => app.log("ERROR", { event: "clip-left" }));
}
