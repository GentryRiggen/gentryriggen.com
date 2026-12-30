import { useState, type ReactNode } from "react";
import type { AnswerRecord } from "@/lib/quiz/api";
import {
  CONCERN_WORDS,
  decidedByWords,
  HEARD_WORDS,
  LISTEN_WORDS,
  thinkingWords,
} from "@/lib/quiz/client/parentWords";
import { TickIcon } from "../icons";
import { READING } from "../look";
import { LOOKED_AT, MAIN_BUTTON, NEEDS, SETTLED, SOFT, WORRY } from "./look";
import PlayButton from "./PlayButton";

/** Exactly what came, as text and nothing else. */
function Words({ children }: { children: string }) {
  return (
    <blockquote
      className={`${READING} text-lg leading-snug break-words whitespace-pre-wrap`}
    >
      &ldquo;<bdi>{children}</bdi>&rdquo;
    </blockquote>
  );
}

/** What was said, typed or tapped, word for word. */
export function WhatTheySaid({ answer }: { answer: AnswerRecord }) {
  const { answeredBy, words, tapped, verdict, clip } = answer;
  const isLost =
    answeredBy !== "dont_know" &&
    verdict === "failed" &&
    words === null &&
    tapped === null &&
    clip === "none";
  if (isLost) {
    return (
      <p className="text-lg">
        They answered here, but Dunno couldn&rsquo;t save it, so the answer is
        lost
      </p>
    );
  }
  switch (answeredBy) {
    case "tapped":
      return (
        <p className="text-lg">
          Tapped <span className={`${READING} font-bold`}>{tapped}</span>
        </p>
      );
    case "dont_know":
      return (
        <p className="text-lg">Pressed &ldquo;I don&rsquo;t know&rdquo;</p>
      );
    case "no_mic":
      return (
        <p className="text-lg">
          They skipped this one, because the microphone wasn&rsquo;t working or
          Dunno couldn&rsquo;t understand them
        </p>
      );
    case "typed":
      return (
        <>
          <p className={`text-sm ${SOFT}`}>Typed</p>
          <Words>{words ?? ""}</Words>
        </>
      );
    case "said":
      if (words === null) {
        return (
          <p className="text-lg">
            They said something, but it couldn&rsquo;t be turned into words
          </p>
        );
      }
      return words.trim() === "" ? (
        <p className="text-lg">Nothing was heard</p>
      ) : (
        <Words>{words}</Words>
      );
  }
}

function Facts({ answer }: { answer: AnswerRecord }) {
  const facts = [decidedByWords(answer), thinkingWords(answer)].filter(Boolean);
  const { reading } = answer;
  return (
    <>
      <p className="text-[0.95rem]">
        {answer.answeredBy !== "dont_know" &&
          answer.answeredBy !== "no_mic" && (
            <span className="font-semibold">{HEARD_WORDS[answer.verdict]}</span>
          )}
        <span className={SOFT}>
          {answer.answeredBy !== "dont_know" &&
            answer.answeredBy !== "no_mic" &&
            facts.length > 0 &&
            ", "}
          {facts.join(", ")}
        </span>
      </p>
      {reading && (
        <p className={`text-[0.95rem] ${SOFT}`}>
          About {reading.matched} of {reading.total} words matched (an estimate)
        </p>
      )}
      {answer.reason && (
        <p className={`text-[0.95rem] break-words ${SOFT}`}>
          Why: <bdi>{answer.reason}</bdi>
        </p>
      )}
    </>
  );
}

interface LookProps {
  answer: AnswerRecord;
  isUnseen: boolean;
  isBusy: boolean;
  /** null: deciding the question settles it. */
  onSeen: ((answerId: string) => void) | null;
  children?: ReactNode;
}

/**
 * An answer that must be looked at, with what it is about. Once it has been, it
 * stays as it is and only says so, or what is under it would come up under the
 * finger.
 */
export function LookAtThis({
  answer,
  isUnseen,
  isBusy,
  onSeen,
  children,
}: LookProps) {
  const words = answer.concern ? CONCERN_WORDS[answer.concern] : LISTEN_WORDS;
  const [first] = useState({ isUnseen, hasButton: onSeen !== null });
  if (!isUnseen && !first.isUnseen) {
    return (
      <div className="space-y-2">
        {children}
        <p className={`text-sm ${SOFT}`}>You&rsquo;ve seen to this one.</p>
      </div>
    );
  }
  return (
    <div
      className={`space-y-3 rounded-xl p-3.5 ${
        !isUnseen ? SETTLED : answer.concern ? WORRY : NEEDS
      }`}
    >
      <div>
        <p className="font-bold">{words.title}</p>
        <p className="text-[0.95rem]">{words.text}</p>
      </div>
      {children}
      {first.hasButton && (
        // Never taken away or disabled: whoever is on it would lose their place.
        <button
          type="button"
          aria-disabled={isBusy || !isUnseen}
          onClick={() => {
            if (isUnseen && !isBusy) onSeen?.(answer.id);
          }}
          className={
            isUnseen ? `${MAIN_BUTTON} aria-disabled:opacity-50` : LOOKED_AT
          }
        >
          {isUnseen ? (
            "I’ve looked at this"
          ) : (
            <>
              <TickIcon className="size-5" />
              Looked at
            </>
          )}
        </button>
      )}
    </div>
  );
}

/** One try, whole. */
export function TryBody({ answer }: { answer: AnswerRecord }) {
  return (
    <div className="space-y-1.5">
      <WhatTheySaid answer={answer} />
      <Facts answer={answer} />
      <PlayButton answer={answer} />
    </div>
  );
}
