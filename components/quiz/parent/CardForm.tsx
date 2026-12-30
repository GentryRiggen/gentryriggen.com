"use client";

import { useEffect, useRef, useState } from "react";
import {
  cardTroubles,
  rewritten,
  type EditCard,
} from "@/lib/quiz/client/parentSets";
import { LONGEST, oneLine } from "@/lib/quiz/sets";
import { READING } from "../look";
import GrowingField from "./GrowingField";
import { FIELD, MAIN_BUTTON, SOFT, TEXT_BUTTON } from "./look";
import { ErrorLine, Fold } from "./ui";

/** Everything on one line, and no empty right answers. */
function tidy(card: EditCard): EditCard {
  const { expected, choices } = card;
  return {
    ...card,
    say: oneLine(card.say),
    answer: oneLine(card.answer),
    hint: oneLine(card.hint),
    otherWay: oneLine(card.otherWay),
    ...(choices && {
      choices: choices.map(({ label }) => ({ label: oneLine(label) })),
    }),
    expected:
      expected.kind === "tap"
        ? { ...expected, answer: oneLine(expected.answer) }
        : expected.kind === "number"
          ? expected
          : {
              ...expected,
              accept: expected.accept.map(oneLine).filter((one) => one !== ""),
              mustInclude: oneLine(expected.mustInclude),
            },
  };
}

/**
 * One question being changed, or written. The question and its answer are
 * enough; whatever hangs on them follows, and is there to be seen to.
 */
export default function CardForm({
  card,
  isNew,
  onKeep,
  onCancel,
}: {
  card: EditCard;
  isNew: boolean;
  onKeep: (card: EditCard) => void;
  onCancel: () => void;
}) {
  const [say, setSay] = useState(card.say);
  const [answer, setAnswer] = useState(card.answer);
  /** What they changed of the rest themselves. It is never written over. */
  const [own, setOwn] = useState<Partial<EditCard>>({});
  const [isTried, setIsTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    form.current?.scrollIntoView?.({ block: "nearest" });
  }, []);
  const now: EditCard = {
    ...rewritten(card, { say: oneLine(say), answer: oneLine(answer) }),
    ...own,
  };
  const { expected } = now;
  const troubles = isTried ? cardTroubles(tidy(now)) : {};
  const followed =
    !isNew &&
    (now.otherWay !== card.otherWay ||
      JSON.stringify(expected) !== JSON.stringify(card.expected)) &&
    Object.keys(own).length === 0;
  const hasTroubleInside = Object.keys(troubles).some(
    (field) => field !== "say" && field !== "answer"
  );

  const keep = () => {
    const kept = tidy(now);
    setIsTried(true);
    if (Object.keys(cardTroubles(kept)).length > 0) return;
    // Whatever was doubted about it, they have been through it now.
    onKeep({ ...kept, doubt: null });
  };

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        keep();
      }}
      className="scroll-my-3 space-y-4 p-4 sm:p-5"
    >
      <GrowingField
        label="Question"
        value={say}
        onChange={setSay}
        trouble={troubles.say}
        maxLength={LONGEST.say}
        rows={2}
        isFocused
        className={`${READING} text-lg! font-bold`}
      />
      <GrowingField
        label={isNew ? "Answer" : "What Dunno says is the answer"}
        value={answer}
        onChange={setAnswer}
        trouble={troubles.answer}
        maxLength={LONGEST.answer}
        rows={2}
      />
      {expected.kind === "number" && !isNew && (
        <label className="block space-y-1">
          <span className="block font-semibold">The number that is right</span>
          <input
            inputMode="numeric"
            value={String(expected.value)}
            onChange={({ target }) =>
              setOwn({
                ...own,
                expected: {
                  kind: "number",
                  value: Number(target.value.replace(/\D/g, "").slice(0, 9)),
                },
              })
            }
            className={`${FIELD} max-w-40`}
          />
        </label>
      )}
      {expected.kind === "tap" && now.choices && (
        <fieldset className="space-y-2">
          <legend className="font-semibold">
            They tap one of these. Which is right?
          </legend>
          {now.choices.map(({ label }, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <input
                type="radio"
                name={`right-${card.key}`}
                aria-label={`${label || `Choice ${i + 1}`} is right`}
                checked={expected.answer === label}
                onChange={() =>
                  setOwn({ ...own, expected: { kind: "tap", answer: label } })
                }
                className="m-3 size-5 shrink-0 accent-dunno-ink dark:accent-[#e3eeea]"
              />
              <input
                value={label}
                aria-label={`Choice ${i + 1}`}
                maxLength={LONGEST.choice}
                onChange={({ target }) =>
                  setOwn({
                    ...own,
                    choices: now.choices!.map((one, n) =>
                      n === i ? { label: target.value } : one
                    ),
                    ...(expected.answer === label && {
                      expected: { kind: "tap", answer: target.value },
                    }),
                  })
                }
                className={FIELD}
              />
            </span>
          ))}
          {troubles.choices && <ErrorLine>{troubles.choices}</ErrorLine>}
        </fieldset>
      )}
      {followed && (
        <p role="status" className={`text-[0.95rem] ${SOFT}`}>
          The other wording and what counts as right follow what you wrote. Have
          a look below if you like.
        </p>
      )}
      <div>
        <Fold
          // Opened for them when that is where the trouble is.
          key={String(hasTroubleInside)}
          isOpenAtFirst={hasTroubleInside}
          head={
            <span className="font-semibold">
              Hint, other wording{" "}
              {"accept" in expected ? "and what counts" : ""}
            </span>
          }
        >
          <div className="space-y-4 pt-2 pb-1">
            <GrowingField
              label="Hint"
              note="After the first miss."
              value={now.hint}
              onChange={(hint) => setOwn({ ...own, hint })}
              trouble={troubles.hint}
              maxLength={LONGEST.hint}
            />
            <GrowingField
              label="The question in other words"
              note="For asking once more, after the answer."
              value={now.otherWay}
              onChange={(otherWay) => setOwn({ ...own, otherWay })}
              trouble={troubles.otherWay}
              maxLength={LONGEST.otherWay}
            />
            {(expected.kind === "phrase" || expected.kind === "open") && (
              <>
                <GrowingField
                  label="What an answer has to say"
                  note="Claude goes by this when it listens to them."
                  value={expected.mustInclude}
                  onChange={(mustInclude) =>
                    setOwn({ ...own, expected: { ...expected, mustInclude } })
                  }
                  trouble={troubles.mustInclude}
                  maxLength={LONGEST.mustInclude}
                />
                <GrowingField
                  label="Right answers, for example"
                  note="One on each line."
                  isLines
                  value={expected.accept.join("\n")}
                  onChange={(text) =>
                    setOwn({
                      ...own,
                      expected: { ...expected, accept: text.split("\n") },
                    })
                  }
                  trouble={troubles.accept}
                  maxLength={3_000}
                />
              </>
            )}
          </div>
        </Fold>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={MAIN_BUTTON}>
          {isNew ? "Add it" : "Done"}
        </button>
        <button type="button" onClick={onCancel} className={TEXT_BUTTON}>
          Cancel
        </button>
      </div>
    </form>
  );
}
