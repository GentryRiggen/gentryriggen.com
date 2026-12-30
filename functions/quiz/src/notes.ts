import { z } from "zod";
import { NOTE_KINDS, type Note, type NewNote } from "@/lib/quiz/api";
import type { App, Family } from "./db";
import { Refusal } from "./http";
import { clipLength } from "./wav";

// What the parent says about the game while playing as a child: for whoever
// mends it. It says nothing about how a child is doing, and changes nothing.

const MOST = 300;
const short = z.string().max(300);
const words = z.string().max(2_000);

export const noteBody: z.ZodType<NewNote> = z.strictObject({
  text: z.string().trim().min(1).max(2_000),
  kind: z.enum(NOTE_KINDS).nullable(),
  about: z.strictObject({
    screen: z.string().max(40),
    kidId: z.string().max(128).nullable(),
    questionId: z.string().max(60).nullable(),
    stage: z.string().max(20).nullable(),
    say: short.nullable(),
    last: z
      .strictObject({
        questionId: z.string().max(60),
        stage: z.string().max(20),
        say: short,
        answeredBy: z.string().max(20),
        words: words.nullable(),
        tapped: short.nullable(),
        verdict: z.string().max(20),
        decidedBy: z.string().max(20),
        reason: words.nullable(),
        hearMs: z.number().nullable(),
      })
      .nullable(),
    version: z.string().max(40),
    width: z.number().int().min(0).max(20_000),
    height: z.number().int().min(0).max(20_000),
    browser: z.string().max(400),
  }),
});

const clipPath = (home: Family, id: string) => `${home.id}/notes/${id}.wav`;

export async function addNote(app: App, home: Family, note: NewNote) {
  const ref = home.notes.doc();
  await ref.set({ ...note, at: app.now(), hasClip: false });
  return { id: ref.id };
}

/** The answer it is about, as it sounded. It goes when its 30 days are up. */
export async function addNoteClip(
  app: App,
  home: Family,
  id: string,
  wav: Buffer
) {
  clipLength(wav);
  const ref = home.notes.doc(id);
  if (!(await ref.get()).exists) throw new Refusal(404, "not_found");
  await app.clips.save(clipPath(home, id), wav);
  await ref.update({ hasClip: true });
}

/** Newest first. */
export async function listNotes(home: Family): Promise<Note[]> {
  const { docs } = await home.notes.orderBy("at", "desc").limit(MOST).get();
  return docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function readNoteClip(app: App, home: Family, id: string) {
  const wav = await app.clips.read(clipPath(home, id));
  if (!wav) throw new Refusal(404, "not_found");
  return wav;
}

export async function deleteNote(app: App, home: Family, id: string) {
  await app.clips.remove(clipPath(home, id));
  await home.notes.doc(id).delete();
}
