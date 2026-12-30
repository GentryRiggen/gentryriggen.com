import { placeOf } from "@/lib/quiz/boat/rooms";
import type { Result } from "@/lib/quiz/round/machine";
import { countIn } from "@/lib/quiz/levels/questions";
import {
  afterRound,
  gradeOf,
  restingOf,
  undo,
  wake,
  type LevelState,
} from "@/lib/quiz/levels/rules";
import type { UndoMove } from "@/lib/quiz/levels/view";
import type { Level, SkillId } from "@/lib/quiz/types";
import { dayIn } from "./days";
import type { App, Family, KidDoc, RoundDoc, StoredItem } from "./db";
import { Refusal } from "./http";
import { gotAway } from "./tricky";

// Levels that move by themselves, and skills that rest. What the rules are is
// in lib/quiz/levels: this is where they are read and written.

export const stateOf = ({
  levels,
  paces = {},
  moves = [],
  focus = [],
}: KidDoc): LevelState => ({ levels, paces, moves, focus });

/** As a round picks them: any of the skill's grade. */
export const hasAny = (skill: SkillId, level: Level): boolean =>
  countIn(skill, gradeOf(level)) > 0;

/** What a new round goes by, besides what they have seen. */
export const planFor = (kid: KidDoc, now: number) => ({
  levels: kid.levels,
  focus: kid.focus,
  resting: restingOf(stateOf(kid), now, countIn),
  ask: kid.askNext ?? null,
});

/** Where home is, for days to be days there. null: no iPad has said it yet. */
export const zoneOf = async (home: Family): Promise<string | null> =>
  (await home.doc.get()).data()?.zone ?? null;

/**
 * What approving a round makes of the levels. Nothing at all before anybody
 * knows where home is, as two days could be one there.
 */
export function levelsAfter(
  kid: KidDoc,
  roundId: string,
  round: RoundDoc,
  resultOf: (item: StoredItem) => Result | null,
  zone: string | null,
  now: number
): Pick<KidDoc, "levels" | "paces" | "moves"> | null {
  if (!zone) return null;
  const results = round.items.flatMap((item) => {
    const { skill, questionId } = item;
    const place = placeOf(questionId);
    const result = resultOf(item);
    // A grown-up's own question is no skill's.
    if (item.own || !skill || !place) return [];
    if (!result || result === "needs_parent") return [];
    // It was from the level above, and nobody has to know that yet.
    if (gotAway(item, result)) return [];
    return [{ skill, grade: gradeOf(place.level), result }];
  });
  const { createdAt, sentAt } = round;
  const day = dayIn(zone)(sentAt ?? now);
  const played = { id: roundId, createdAt, day, results };
  const { levels, paces, moves } = afterRound(
    stateOf(kid),
    played,
    now,
    countIn
  );
  return { levels, paces, moves };
}

/**
 * Takes back one move, if it is still how things are. From a page that was
 * opened before something else changed the level, it changes nothing.
 */
export async function undoMove(
  app: App,
  home: Family,
  kidId: string,
  move: UndoMove
) {
  const ref = home.kids.doc(kidId);
  await app.db.runTransaction(async (tx) => {
    const kid = (await tx.get(ref)).data();
    if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
    const before = stateOf(kid);
    const after = undo(before, move, app.now());
    if (!after) throw new Refusal(409, "level_changed");
    if (after === before) return;
    const { levels, paces, moves } = after;
    tx.update(ref, { levels, paces, moves });
  });
}

export async function changeSkill(
  app: App,
  home: Family,
  kidId: string,
  skill: SkillId,
  change: (
    kid: KidDoc,
    tx: FirebaseFirestore.Transaction
  ) => Partial<KidDoc> | null | Promise<Partial<KidDoc> | null>
) {
  const ref = home.kids.doc(kidId);
  await app.db.runTransaction(async (tx) => {
    const kid = (await tx.get(ref)).data();
    if (!kid || kid.isDeleting) throw new Refusal(404, "no_kid");
    // Left out by the grown-up, and then nobody asks for it or wakes it.
    if (kid.levels[skill] === null) throw new Refusal(400, "bad_request");
    const changed = await change(kid, tx);
    if (changed) tx.update(ref, changed);
  });
}

/** Wakes one that rests, or lets it rest again. If it is so already, fine. */
export const wakeSkill = (
  app: App,
  home: Family,
  kidId: string,
  skill: SkillId,
  isAwake: boolean
) =>
  changeSkill(app, home, kidId, skill, (kid) => {
    const paces = wake(stateOf(kid), skill, isAwake, app.now(), countIn);
    return paces && { paces };
  });
