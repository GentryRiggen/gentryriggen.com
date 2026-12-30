"use client";

import { useCallback, useEffect, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import type { ParentKid } from "@/lib/quiz/api";
import type { ParentApi, ParentReply } from "@/lib/quiz/client/parentApi";
import {
  cardsIn,
  changeOf,
  editCard,
  isChanged,
  isSaved,
  namesFor,
  setTrouble,
  toCheck,
  type EditCard,
  type SetEdit,
} from "@/lib/quiz/client/parentSets";
import { failureWords, plural } from "@/lib/quiz/client/parentWords";
import {
  MAX_SET_QUESTIONS,
  MAX_TITLE,
  ownCard,
  type ParentSet,
} from "@/lib/quiz/sets";
import { NextIcon } from "../icons";
import { DISPLAY } from "../look";
import CardForm from "./CardForm";
import CardView, { LeftOut } from "./CardView";
import DeleteSet from "./DeleteSet";
import KidChips from "./KidChips";
import {
  BLEED,
  CARD,
  FIELD,
  LINE,
  MAIN_BUTTON,
  NAME,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import { isStray, moved } from "./stray";
import { ErrorLine, Pending, Trouble } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";
import type { SetWork } from "./useSetWork";

interface SetPageProps {
  api: ParentApi;
  setId: string;
  kids: ParentKid[];
  work: SetWork;
  /** Done with it, and what to say about that. */
  onDone: (said: string) => void;
  /** To play it themselves, as this child. */
  onTry: (kidId: string) => void;
  onBack: () => void;
}

const hasIt = (who: string, count: number, title: string, when: string) =>
  `${who} ${count > 1 ? "have" : "has"} “${title}” ${when}. It’s there the next time they open Dunno.`;

/** One set, to go through and give, or to change. */
export default function SetPage(props: SetPageProps) {
  const { work, setId, onBack } = props;
  const edit = work.edits[setId];
  return (
    <div className={`space-y-5 ${edit ? "" : SAFE_BOTTOM}`}>
      <button
        type="button"
        onClick={() => {
          // Nothing in it to lose, so next time it comes from the function.
          if (edit && !isChanged(edit)) work.drop(setId);
          onBack();
        }}
        className={`${TEXT_BUTTON} no-underline!`}
      >
        <NextIcon className="-ml-1.5 size-5 rotate-180" />
        All sets
      </button>
      {edit ? <Editor {...props} edit={edit} /> : <Loading {...props} />}
    </div>
  );
}

function Loading({ api, setId, work }: SetPageProps) {
  const { begin, check } = work;
  const { value, failure, again } = useLoad(
    useCallback(() => api.set(setId), [api, setId])
  );
  const set = value?.set;
  useEffect(() => {
    if (!set || set.isDeleting) return;
    begin(set);
    // Its second look was cut short, or never came.
    if (set.status === "draft" && !set.isChecked) check(set.id);
  }, [set, begin, check]);
  if (failure?.why === "not_found" || set?.isDeleting) {
    return <Trouble>That set isn&rsquo;t there any more.</Trouble>;
  }
  return <Pending failure={failure} onAgain={again} />;
}

function Editor({
  api,
  setId,
  kids: all,
  work,
  edit: begun,
  onDone,
  onTry,
}: SetPageProps & { edit: SetEdit }) {
  const kids = all.filter(({ isDeleting }) => !isDeleting);
  // One who was deleted since is no longer anybody it can be for.
  const edit = {
    ...begun,
    kidIds: begun.kidIds.filter((id) => kids.some((kid) => kid.id === id)),
  };
  const { base, title, kidIds, cards } = edit;
  const [changing, setChanging] = useState<string | null>(null);
  const [adding, setAdding] = useState<EditCard | null>(null);
  const [trouble, setTroubleWords] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  /** Which one gets another in its place, or "more" for one at the end. */
  const [writing, setWriting] = useState<string | null>(null);
  const [cardTrouble, setCardTrouble] = useState<[string, string] | null>(null);
  const [deleteTrouble, setDeleteTrouble] = useState<string | null>(null);
  const saving = useAct();
  const asking = useAct();
  const deleting = useAct();
  const giving = useAct();
  // It has only just come under the finger, or an error has pushed it down.
  useEffect(moved, [trouble, changing, adding]);

  const isGiven = base.status === "given";
  const isDirty = isChanged(begun);
  const checking = isGiven ? undefined : work.checks[setId];
  const listed = cardsIn(edit);
  const marked = toCheck(edit);
  const isFull = listed.length >= MAX_SET_QUESTIONS;
  const isStored = base.version > 0 || base.questions.length > 0;
  const who = namesFor(kids, kidIds);
  /** Those who have been through all of it, so it is off their line. */
  const through = kidIds.filter((id) => base.left?.[id] === 0);

  const change = (next: Partial<SetEdit> | ((now: SetEdit) => SetEdit)) => {
    setTroubleWords(null);
    work.change(setId, (now) =>
      typeof next === "function" ? next(now) : { ...now, ...next }
    );
  };
  const put = (key: string, card: Partial<EditCard>) =>
    change((now) => ({
      ...now,
      cards: now.cards.map((one) =>
        one.key === key ? { ...one, ...card } : one
      ),
    }));

  /** Another one from Claude, unlike all of these. */
  async function another(place: string) {
    setCardTrouble(null);
    setWriting(place);
    const reply = await asking.act(() =>
      api.anotherQuestion({
        topic: base.topic,
        kidId: kidIds[0] ?? kids[0].id,
        // The ones left out too: they weren't wanted.
        asked: cards.map(({ say }) => say),
      })
    );
    setWriting(null);
    if (!reply) return;
    if (!reply.ok) return setCardTrouble([place, failureWords(reply)]);
    if ("declined" in reply.value) {
      return setCardTrouble([place, reply.value.declined]);
    }
    const { question } = reply.value;
    const card = editCard({
      ...question,
      // Not there: the second look at it failed, so theirs is the only one.
      doubt:
        question.doubt === undefined
          ? "The second check of this one didn’t work, so mind the answer."
          : question.doubt,
    });
    change((now) => ({
      ...now,
      cards:
        place === "more"
          ? [...now.cards, card]
          : now.cards.map((one) => (one.key === place ? card : one)),
    }));
  }

  async function save() {
    if (isStray()) return;
    const inTheWay = setTrouble(edit);
    if (inTheWay) return setTroubleWords(inTheWay);
    if (marked.length > 0) {
      setTroubleWords(
        `${plural(marked.length, "question")} to check first. Change it, leave it out, or say that it’s right.`
      );
      document
        .getElementById(`card-${marked[0].key}`)
        ?.scrollIntoView?.({ block: "start", behavior: "smooth" });
      return;
    }
    const sent = changeOf(edit);
    const reply = await saving.act(
      async (): Promise<ParentReply<{ set: ParentSet }>> => {
        const first = await api.saveSet(setId, sent);
        if (first.ok || !["offline", "set_changed"].includes(first.why)) {
          return first;
        }
        // The answer may have been lost, and not what was sent.
        const now = await api.set(setId);
        return now.ok && isSaved(now.value.set, sent) ? now : first;
      }
    );
    if (!reply) return;
    if (!reply.ok) {
      setIsStale(reply.why === "set_changed");
      return setTroubleWords(failureWords(reply));
    }
    work.drop(setId);
    onDone(
      isGiven
        ? `“${sent.title}” is saved. ${who} will have it like this from the next round.`
        : hasIt(who, kidIds.length, sent.title, "now")
    );
  }

  async function giveAgain() {
    if (isStray()) return;
    const reply = await giving.act(() =>
      api.giveAgain(setId, { kidIds: through })
    );
    if (!reply) return;
    if (!reply.ok) return setTroubleWords(failureWords(reply));
    work.drop(setId);
    onDone(hasIt(namesFor(kids, through), through.length, title, "again"));
  }

  async function remove() {
    if (isStored) {
      const reply = await deleting.act(() => api.deleteSet(setId));
      if (!reply) return;
      if (!reply.ok) return setDeleteTrouble(failureWords(reply));
    }
    work.drop(setId);
    onDone("The set is deleted.");
  }

  const nthOf = (key: string) =>
    listed.findIndex((card) => card.key === key) + 1;
  const isOff = saving.isBusy || deleting.isBusy || giving.isBusy;
  const isEditing = changing !== null || adding !== null;

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-x-9 gap-y-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <header className="space-y-5 lg:sticky lg:top-5">
          <label className="block space-y-1">
            <span className={`block text-sm font-semibold ${SOFT}`}>
              The set&rsquo;s name, as the child sees it
            </span>
            <input
              value={title}
              maxLength={MAX_TITLE}
              autoComplete="off"
              placeholder="A short name"
              onChange={({ target }) => change({ title: target.value })}
              className={`${FIELD} ${DISPLAY} min-h-13! text-2xl! font-bold`}
            />
          </label>
          {(kids.length > 1 || kidIds.length === 0) && (
            <div className="space-y-2">
              <p className="font-semibold">Who is it for?</p>
              <KidChips
                label="Who is it for?"
                kids={kids}
                chosen={kidIds}
                isOff={isOff}
                onPress={({ id }) =>
                  change({
                    kidIds: kidIds.includes(id)
                      ? kidIds.filter((one) => one !== id)
                      : [...kidIds, id],
                  })
                }
              />
            </div>
          )}
          {/* What we wrote is recorded. This can't be, ahead of time. */}
          <p className={`text-[0.95rem] ${SOFT}`}>
            Dunno reads these in the iPad&rsquo;s own voice for now.
          </p>
          {!isGiven && listed.length > 0 && (
            <div role="status" className={`${CARD} space-y-1 px-4 py-3`}>
              <p>
                <span className="font-semibold">Read them through first. </span>
                Nobody has them until you say so.
              </p>
              {checking === "on" && (
                <p className={`text-[0.95rem] ${SOFT}`}>
                  Claude is answering them itself now, without the answers, to
                  find any that are wrong. It takes about half a minute.
                </p>
              )}
              {typeof checking === "object" && (
                <p className="text-[0.95rem]">
                  The second check didn&rsquo;t work, so mind the answers.{" "}
                  {checking.failed}{" "}
                  <button
                    type="button"
                    onClick={() => work.check(setId)}
                    className={`${TEXT_BUTTON} min-h-0!`}
                  >
                    Check again
                  </button>
                </p>
              )}
              {base.isChecked && !checking && (
                <p className={`text-[0.95rem] ${SOFT}`}>
                  {marked.length > 0
                    ? `Claude checked them, and ${marked.length === 1 ? "one is" : `${marked.length} are`} marked for you.`
                    : base.questions.some(({ doubt }) => doubt)
                      ? "You’ve been through what Claude had marked."
                      : "Claude checked them, and had nothing to say against them. It can still be wrong."}
                </p>
              )}
            </div>
          )}
        </header>

        <div className="space-y-5">
          <ol className="space-y-3">
            {cards.map((card) => (
              <li key={card.key}>
                {card.isOut ? (
                  <LeftOut
                    card={card}
                    onBack={() => !isFull && put(card.key, { isOut: false })}
                  />
                ) : changing === card.key ? (
                  <div className={CARD}>
                    <CardForm
                      card={card}
                      isNew={false}
                      onKeep={(next) => {
                        put(card.key, next);
                        setChanging(null);
                      }}
                      onCancel={() => setChanging(null)}
                    />
                  </div>
                ) : (
                  <CardView
                    card={card}
                    nth={nthOf(card.key)}
                    isReplacing={writing === card.key}
                    isOff={isOff || writing === card.key}
                    trouble={
                      cardTrouble?.[0] === card.key ? cardTrouble[1] : null
                    }
                    onReplace={
                      base.topic === "" || (writing && writing !== card.key)
                        ? null
                        : () => void another(card.key)
                    }
                    onChange={() => {
                      setAdding(null);
                      setChanging(card.key);
                    }}
                    onOut={() => put(card.key, { isOut: true })}
                    onFine={() => put(card.key, { doubt: null })}
                  />
                )}
              </li>
            ))}
          </ol>

          {adding ? (
            <div className={CARD}>
              <CardForm
                card={adding}
                isNew
                onKeep={(card) => {
                  change((now) => ({ ...now, cards: [...now.cards, card] }));
                  setAdding(null);
                }}
                onCancel={() => setAdding(null)}
              />
            </div>
          ) : isFull ? (
            <p className={SOFT}>
              {MAX_SET_QUESTIONS} is as many as a set can have.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isOff}
                  onClick={() => {
                    setChanging(null);
                    setAdding(editCard(ownCard("", "")));
                  }}
                  className={SIDE_BUTTON}
                >
                  {listed.length > 0 ? "Add my own" : "Add a question"}
                </button>
                {base.topic !== "" && (!writing || writing === "more") && (
                  <button
                    type="button"
                    disabled={isOff || writing !== null}
                    onClick={() => void another("more")}
                    className={SIDE_BUTTON}
                  >
                    {writing ? "Writing one more…" : "One more from Claude"}
                  </button>
                )}
              </div>
              {cardTrouble?.[0] === "more" && (
                <Trouble>{cardTrouble[1]}</Trouble>
              )}
            </div>
          )}

          {isStored && (
            <DeleteSet
              who={isGiven ? namesFor(kids, base.kidIds) : null}
              isBusy={deleting.isBusy}
              trouble={deleteTrouble}
              onDelete={() => void remove()}
            />
          )}
        </div>
      </div>
      {/* The question being changed has buttons of its own. */}
      {!isEditing && (
        <div
          className={`sticky bottom-0 ${BLEED} border-t bg-[#eef6f2] pt-3 dark:bg-[#0d1b21] ${LINE} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          <div className="space-y-2.5">
            {trouble && <ErrorLine>{trouble}</ErrorLine>}
            {isStale && (
              <button
                type="button"
                onClick={() => work.drop(setId)}
                className={SIDE_BUTTON}
              >
                Show me the newest, without my changes
              </button>
            )}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {isGiven && !isDirty ? (
                <>
                  <p
                    className={`${NAME} flex min-h-11 items-center font-semibold`}
                  >
                    {through.length > 0
                      ? `${namesFor(kids, through)} ${through.length > 1 ? "have" : "has"} done all of it`
                      : `${who} ${kidIds.length > 1 ? "have" : "has"} this set`}
                  </p>
                  {through.length > 0 && (
                    <button
                      type="button"
                      disabled={isOff}
                      onClick={() => void giveAgain()}
                      className={`${SIDE_BUTTON} ${NAME} max-w-full`}
                    >
                      {giving.isBusy
                        ? "Giving…"
                        : through.length < kidIds.length
                          ? `Give it to ${namesFor(kids, through)} again`
                          : "Give it again"}
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  disabled={isOff || checking === "on" || writing !== null}
                  onClick={() => void save()}
                  className={`${MAIN_BUTTON} ${NAME} max-w-full`}
                >
                  {saving.isBusy
                    ? isGiven
                      ? "Saving…"
                      : "Giving…"
                    : checking === "on"
                      ? "Being checked…"
                      : isGiven
                        ? "Save changes"
                        : kidIds.length === 0
                          ? "Give it"
                          : `Give it to ${who}`}
                </button>
              )}
              {isStored && !isDirty && kids.length > 0 && (
                <button
                  type="button"
                  disabled={isOff}
                  onClick={() => onTry(kidIds[0] ?? kids[0].id)}
                  className={TEXT_BUTTON}
                >
                  {isGiven ? "Try it yourself" : "Try it yourself first"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
