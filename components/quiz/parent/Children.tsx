"use client";

import { useCallback, useState } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import type {
  KidChange,
  KidFields,
  ParentApi,
} from "@/lib/quiz/client/parentApi";
import { skillHistory } from "@/lib/quiz/client/parentReview";
import { setHistory } from "@/lib/quiz/client/parentSets";
import {
  failureWords,
  levelLine,
  SKILL_IDS,
} from "@/lib/quiz/client/parentWords";
import type { Question } from "@/lib/quiz/types";
import KidForm, { allAt } from "./KidForm";
import {
  CARD,
  DANGER,
  LINE,
  MAIN_BUTTON,
  NAME,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import KidSkills from "./KidSkills";
import SetProgress from "./SetProgress";
import SureToDelete from "./SureToDelete";
import { ErrorLine, Heading, KidDot, Pending, Told } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";

interface ChildrenProps {
  api: ParentApi;
  kids: ParentKid[];
  onChanged: () => Promise<void>;
}

const NEW_KID: KidFields = { name: "", color: "teal", levels: allAt(1) };

/** Only what is different, so another phone's change isn't undone. */
export function changesOf(kid: ParentKid, fields: KidFields): KidChange {
  const levels = Object.fromEntries(
    SKILL_IDS.filter((skill) => kid.levels[skill] !== fields.levels[skill]).map(
      (skill) => [skill, fields.levels[skill]]
    )
  );
  return {
    ...(kid.name !== fields.name && { name: fields.name }),
    ...(kid.color !== fields.color && { color: fields.color }),
    ...(Object.keys(levels).length > 0 && { levels }),
  };
}

type Open = { id: string; to: "change" | "delete" } | "new" | null;

export default function Children({ api, kids, onChanged }: ChildrenProps) {
  const [open, setOpen] = useState<Open>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [told, setTold] = useState<string | null>(null);
  const { act, isBusy } = useAct();
  const all = useLoad(useCallback(() => api.questions(), [api]));
  const questions: Question[] | null = all.value?.questions ?? null;
  const past = useLoad(useCallback(() => api.rounds("approved"), [api]));

  const historyOf = (kidId: string) =>
    skillHistory(past.value?.rounds ?? [], kidId);
  // Changing one is the whole page, with nobody else's beside it.
  const listed =
    open === null
      ? kids
      : kids.filter(({ id }) => open !== "new" && id === open.id);

  const show = (next: Open) => {
    window.scrollTo?.({ top: 0 });
    setTrouble(null);
    setTold(null);
    setOpen(next);
  };
  const finish = async (said: string) => {
    await onChanged();
    setOpen(null);
    setTrouble(null);
    setTold(said);
  };

  const add = (fields: KidFields) =>
    act(async () => {
      const reply = await api.addKid(fields);
      if (reply.ok) {
        await finish(`${fields.name} is added. They show up on the iPad now.`);
      } else {
        // It may have got there all the same, and twice would be two children.
        await onChanged();
        setTrouble(
          reply.why === "offline"
            ? `No answer came. Cancel and look for ${fields.name} in the list: if they're there, it worked.`
            : failureWords(reply)
        );
      }
      return reply;
    });
  const save = (kid: ParentKid, fields: KidFields) =>
    act(async () => {
      const change = changesOf(kid, fields);
      if (Object.keys(change).length === 0) {
        setOpen(null);
        return { ok: true, value: {} };
      }
      const reply = await api.changeKid(kid.id, change);
      if (reply.ok) await finish("Saved.");
      else setTrouble(failureWords(reply));
      return reply;
    });
  const remove = (kid: ParentKid) =>
    act(async () => {
      const reply = await api.deleteKid(kid.id);
      if (reply.ok) await finish("Deleted.");
      else {
        await onChanged();
        setTrouble(`${failureWords(reply)} It may be only half done.`);
      }
      return reply;
    });

  return (
    <section className="space-y-3">
      <Heading>Children</Heading>
      {told && <Told>{told}</Told>}
      <div
        className={`grid grid-cols-1 items-start gap-3 ${open ? "max-w-2xl" : "lg:grid-cols-2"}`}
      >
        {listed.map((kid) => {
          const to = open !== "new" && open?.id === kid.id ? open.to : null;
          return (
            <article key={kid.id} className={`${CARD} p-4 sm:p-5`}>
              <div className="flex items-center gap-3.5">
                <KidDot name={kid.name} color={kid.color} />
                <div className="min-w-0 flex-1">
                  <h3 className={`${NAME} text-lg leading-tight font-bold`}>
                    {kid.name}
                  </h3>
                  <p className={`text-sm ${SOFT}`}>
                    {kid.isDeleting
                      ? "Only half deleted"
                      : levelLine(kid.levels)}
                  </p>
                </div>
                {!to && !kid.isDeleting && (
                  <button
                    type="button"
                    aria-label={`Change ${kid.name}`}
                    onClick={() => show({ id: kid.id, to: "change" })}
                    className={TEXT_BUTTON}
                  >
                    Change
                  </button>
                )}
              </div>
              {!to && !kid.isDeleting && (
                <div className={`mt-4 border-t pt-4 ${LINE}`}>
                  {past.value ? (
                    <>
                      <KidSkills
                        api={api}
                        kid={kid}
                        history={historyOf(kid.id)}
                        onChanged={onChanged}
                      />
                      <SetProgress
                        sets={setHistory(past.value.rounds, kid.id)}
                      />
                    </>
                  ) : (
                    <Pending failure={past.failure} onAgain={past.again} />
                  )}
                </div>
              )}
              {kid.isDeleting && (
                <div className="mt-3 space-y-2">
                  {trouble && <ErrorLine>{trouble}</ErrorLine>}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void remove(kid)}
                    className={SIDE_BUTTON}
                  >
                    {isBusy ? "Deleting…" : "Delete the rest"}
                  </button>
                </div>
              )}
              {to === "change" && (
                <div className={`mt-4 border-t pt-4 ${LINE}`}>
                  <KidForm
                    start={kid}
                    isNew={false}
                    questions={questions}
                    history={historyOf(kid.id)}
                    isBusy={isBusy}
                    trouble={trouble}
                    onSave={(fields) => void save(kid, fields)}
                    onCancel={() => show(null)}
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => show({ id: kid.id, to: "delete" })}
                    className={`${TEXT_BUTTON} ${DANGER} ${NAME} mt-3 text-left`}
                  >
                    Delete {kid.name}
                  </button>
                </div>
              )}
              {to === "delete" && !kid.isDeleting && (
                <SureToDelete
                  api={api}
                  kid={kid}
                  isBusy={isBusy}
                  trouble={trouble}
                  onDelete={() => void remove(kid)}
                  onKeep={() => show(null)}
                />
              )}
            </article>
          );
        })}
      </div>
      {open === "new" ? (
        <article className={`${CARD} max-w-2xl p-4 sm:p-5`}>
          <h3 className="mb-3 text-lg font-bold">A new child</h3>
          <KidForm
            start={NEW_KID}
            isNew
            questions={questions}
            history={{}}
            isBusy={isBusy}
            trouble={trouble}
            onSave={(fields) => void add(fields)}
            onCancel={() => show(null)}
          />
        </article>
      ) : open ? null : (
        <button
          type="button"
          onClick={() => show("new")}
          className={kids.length === 0 ? MAIN_BUTTON : SIDE_BUTTON}
        >
          Add a child
        </button>
      )}
    </section>
  );
}
