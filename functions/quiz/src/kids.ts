import type { Kid, ParentKid } from "@/lib/quiz/api";
import type { SkillId } from "@/lib/quiz/types";
import { keepPast } from "./boat";
import { removeAll } from "./clips";
import type { App, Family, KidDoc } from "./db";
import { deleteAll } from "./db";
import { Refusal } from "./http";

export type KidFields = Pick<KidDoc, "name" | "color" | "levels">;

/** For an iPad: who can play, and nothing about how they do. */
export async function listKids(home: Family): Promise<Kid[]> {
  const kids = await listForParent(home);
  return kids
    .filter((kid) => !kid.isDeleting)
    .map(({ id, name, color }) => ({ id, name, color }));
}

export async function listForParent(home: Family): Promise<ParentKid[]> {
  const { docs } = await home.kids.get();
  return docs
    .map((doc) => {
      const { name, color, levels, focus, createdAt, isDeleting } = doc.data();
      return {
        id: doc.id,
        name,
        color,
        levels,
        focus: focus ?? [],
        createdAt,
        isDeleting: isDeleting === true,
      };
    })
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function addKid(app: App, home: Family, fields: KidFields) {
  const ref = home.kids.doc();
  await ref.set({ ...fields, createdAt: app.now(), roundId: null });
  return { id: ref.id };
}

export async function changeKid(
  app: App,
  home: Family,
  kidId: string,
  fields: Partial<Omit<KidFields, "levels">> & {
    levels?: Partial<KidDoc["levels"]>;
    focus?: SkillId[];
  }
) {
  const ref = home.kids.doc(kidId);
  await app.db.runTransaction(async (tx) => {
    const kid = (await tx.get(ref)).data();
    if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
    const levels = { ...kid.levels, ...fields.levels };
    const isAsked = (skill: SkillId) => levels[skill] !== null;
    if (fields.focus && !fields.focus.every(isAsked)) {
      throw new Refusal(400, "bad_request");
    }
    // One that is left out from now on is no longer worked on either.
    const focus = (fields.focus ?? kid.focus ?? []).filter(isAsked);
    tx.set(ref, { ...kid, ...fields, levels, focus });
  });
}

/**
 * Deletes a child and everything about them. The mark comes first, so nothing
 * new can start, and the child itself last: if this is cut short, the parent
 * still sees them and can ask again.
 */
export async function deleteKid(app: App, home: Family, kidId: string) {
  const ref = home.kids.doc(kidId);
  const isThere = await app.db.runTransaction(async (tx) => {
    if (!(await tx.get(ref)).exists) return false;
    tx.update(ref, { isDeleting: true });
    return true;
  });
  if (!isThere) return;
  await deleteAll(app.db, home.rounds.where("kidId", "==", kidId));
  await deleteAll(app.db, home.answers.where("kidId", "==", kidId));
  await deleteAll(app.db, home.seen(kidId));
  await deleteAll(app.db, home.past(kidId));
  await removeAll(app.clips, `${home.id}/${kidId}/`);
  await ref.delete();
}

/** The same for one round. What it taught us about the child's level stays. */
export async function deleteRound(app: App, home: Family, roundId: string) {
  const ref = home.rounds.doc(roundId);
  const round = await app.db.runTransaction(async (tx) => {
    const round = (await tx.get(ref)).data();
    if (round) tx.update(ref, { isDeleting: true });
    return round;
  });
  if (!round) return;
  const { kidId } = round;
  await keepPast(home, roundId, round);
  await deleteAll(app.db, home.answers.where("roundId", "==", roundId));
  await removeAll(app.clips, `${home.id}/${kidId}/${roundId}/`);
  await ref.delete();
}
