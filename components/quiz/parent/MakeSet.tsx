"use client";

import { useEffect, useRef, useState } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import { DRAFT_COUNTS, MAX_TOPIC, type DraftCount } from "@/lib/quiz/sets";
import Dunno from "../Dunno";
import GrowingField from "./GrowingField";
import KidChips from "./KidChips";
import {
  CARD,
  MAIN_BUTTON,
  NAME,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import { Trouble } from "./ui";
import type { Making } from "./useSetWork";

const EXAMPLES = [
  "Planets",
  "Our trip to the lighthouse museum",
  "Hammerhead sharks",
];

interface MakeSetProps {
  kids: ParentKid[];
  /** What was asked for last and didn't come, with why. */
  making: Making | null;
  /** Never made one: it says what this is. */
  isFirst: boolean;
  onMake: (wish: Making["wish"]) => void;
  /** To write them all themselves, for this child. */
  onOwn: (kidId: string) => void;
}

/** What should they learn? For whom, and how many. */
export default function MakeSet({
  kids,
  making,
  isFirst,
  onMake,
  onOwn,
}: MakeSetProps) {
  const wish = making?.wish;
  const [topic, setTopic] = useState(wish?.topic ?? "");
  const [kidId, setKidId] = useState(wish?.kidId ?? kids[0].id);
  const [count, setCount] = useState<DraftCount>(wish?.count ?? 5);
  const kid = kids.find(({ id }) => id === kidId) ?? kids[0];

  if (making && !making.said) return <Writing wish={making.wish} />;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (topic.trim()) onMake({ topic: topic.trim(), kidId: kid.id, count });
      }}
      className={`${CARD} space-y-5 p-4 sm:p-5`}
    >
      {isFirst && (
        <p>
          Say what you want them to know. Claude writes the questions, you check
          them, and Dunno asks them.
        </p>
      )}
      {making?.said && <Trouble>{making.said.words}</Trouble>}
      <div className="space-y-2.5">
        <GrowingField
          label="What should they learn?"
          isLines
          rows={3}
          value={topic}
          onChange={setTopic}
          maxLength={MAX_TOPIC}
        />
        {isFirst && topic === "" && (
          <div
            role="group"
            aria-label="For example"
            className="flex flex-wrap gap-2"
          >
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setTopic(example)}
                className="min-h-11 touch-manipulation rounded-full bg-dunno-ink/8 px-4 text-left text-[0.95rem] leading-tight font-medium focus-visible:outline-3 focus-visible:outline-offset-2 dark:bg-white/12"
              >
                {example}
              </button>
            ))}
          </div>
        )}
        <p className={`text-sm ${SOFT}`}>
          Leave out names, addresses and phone numbers. And not for spelling:
          letters said out loud are misheard.
        </p>
      </div>
      <div className="flex flex-wrap gap-x-10 gap-y-5">
        {kids.length > 1 && (
          <div className="space-y-2">
            <p className="font-semibold">For</p>
            <KidChips
              label="For"
              kids={kids}
              chosen={[kid.id]}
              onPress={({ id }) => setKidId(id)}
            />
          </div>
        )}
        <div className="space-y-2">
          <p className="font-semibold">How many</p>
          <div role="group" aria-label="How many" className="flex gap-2">
            {DRAFT_COUNTS.map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={count === one}
                onClick={() => setCount(one)}
                className={`${SIDE_BUTTON} aria-pressed:outline-2 aria-pressed:outline-current`}
              >
                {one}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className={`${NAME} text-sm ${SOFT}`}>
        As hard as {kid.name}&rsquo;s other questions.
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="submit"
          disabled={topic.trim() === ""}
          className={MAIN_BUTTON}
        >
          Write {count} questions
        </button>
        <button
          type="button"
          onClick={() => onOwn(kid.id)}
          className={TEXT_BUTTON}
        >
          Write my own
        </button>
      </div>
    </form>
  );
}

/** What is said while they wait, and after how long. */
const WORDS: [number, string][] = [
  [0, "Thinking about what is worth asking"],
  [15, "Writing the questions"],
  [40, "Going over the hints and the answers"],
  [75, "Nearly there. This one is taking a little longer"],
];

/** It takes about a minute, and they may well do something else meanwhile. */
function Writing({ wish }: { wish: Making["wish"] }) {
  const [seconds, setSeconds] = useState(0);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: "nearest" });
    const began = Date.now();
    const timer = setInterval(
      () => setSeconds((Date.now() - began) / 1000),
      1_000
    );
    return () => clearInterval(timer);
  }, []);
  const words = WORDS.filter(([from]) => from <= seconds).pop() ?? WORDS[0];
  return (
    <section
      ref={box}
      aria-label="Writing your set"
      className={`${CARD} flex flex-col items-center gap-3 px-6 py-8 text-center`}
    >
      {/* Drawn in dark ink, so in the dark it needs something light behind. */}
      <span className="rounded-3xl dark:bg-[#cfe7de] dark:px-5 dark:pt-5 dark:pb-3">
        <Dunno pose="think" className="w-20" />
      </span>
      <p role="status" className="text-lg font-bold">
        {words[1]}…
      </p>
      <p className={`max-w-sm break-words ${SOFT}`}>
        <span className="line-clamp-2">“{wish.topic}”</span>
      </p>
      <p className={`max-w-sm text-[0.95rem] ${SOFT}`}>
        {wish.count} questions take about a minute. You can look at something
        else, as long as this page stays open.
      </p>
    </section>
  );
}
