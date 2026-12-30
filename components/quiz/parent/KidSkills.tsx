"use client";

import { useState } from "react";
import { MAX_FOCUS, type ParentKid } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import type { SkillHistory } from "@/lib/quiz/client/parentReview";
import { workingOnWords } from "@/lib/quiz/client/parentToday";
import { SKILL_NAMES } from "@/lib/quiz/client/parentWords";
import type { SkillId } from "@/lib/quiz/types";
import { TickIcon } from "../icons";
import { LINE, SOFT } from "./look";
import SkillProgress from "./SkillProgress";
import { ErrorLine } from "./ui";
import { useFocus } from "./useFocus";

interface KidSkillsProps {
  api: ParentApi;
  kid: ParentKid;
  history: SkillHistory;
  onChanged: () => Promise<void>;
}

/** What rounds lean towards, or how to pick that. */
export function WorkingOn({ focus }: { focus: readonly SkillId[] }) {
  return (
    <div role="status">
      {focus.length > 0 ? (
        <>
          <p>
            <span className="font-semibold">Working on: </span>
            {workingOnWords(focus)}
          </p>
          <p className={`text-sm ${SOFT}`}>
            Up to two of every five questions come from here.
          </p>
        </>
      ) : (
        <p className={`text-[0.95rem] ${SOFT}`}>
          Pick up to three skills to work on, and rounds lean towards them.
        </p>
      )}
    </div>
  );
}

/** What is worked on with this one put on it, or taken off. */
export const toggled = (focus: readonly SkillId[], skill: SkillId) =>
  focus.includes(skill)
    ? focus.filter((one) => one !== skill)
    : [...focus, skill];

/** What a child is working on, and how every skill is going. */
export default function KidSkills({
  api,
  kid,
  history,
  onChanged,
}: KidSkillsProps) {
  const { focus, trouble, save } = useFocus(api, kid, onChanged);
  // An older function wouldn't know what to do with it.
  if (!kid.focus) return <SkillProgress history={history} />;
  return (
    <div className="space-y-4">
      <WorkingOn focus={focus} />
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <SkillProgress
        history={history}
        work={(skill) =>
          kid.levels[skill] === null ? (
            <span className={`shrink-0 text-sm ${SOFT}`}>Left out</span>
          ) : (
            <WorkOn
              skill={skill}
              isOn={focus.includes(skill)}
              isFull={focus.length >= MAX_FOCUS}
              onToggle={() => void save(toggled(focus, skill))}
            />
          )
        }
      />
    </div>
  );
}

export function WorkOn({
  skill,
  isOn,
  isFull,
  onToggle,
}: {
  skill: SkillId;
  isOn: boolean;
  isFull: boolean;
  onToggle: () => void;
}) {
  const [isRefused, setIsRefused] = useState(false);
  const isTooMany = isFull && !isOn;
  return (
    <span className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        aria-pressed={isOn}
        aria-label={`Work on this: ${SKILL_NAMES[skill].name}`}
        onClick={() => {
          setIsRefused(isTooMany);
          if (!isTooMany) onToggle();
        }}
        className={`inline-flex min-h-11 touch-manipulation items-center gap-1.5 rounded-full border px-3.5 text-sm focus-visible:outline-3 ${
          isOn
            ? "border-transparent bg-dunno-ink/8 font-semibold dark:bg-white/12"
            : `font-medium ${LINE} ${SOFT}`
        }`}
      >
        {isOn && <TickIcon className="size-4" />}
        Work on this
      </button>
      <span role="status" className="max-w-36 text-right text-sm">
        {isRefused && isTooMany && "Three at most. Take one off first."}
      </span>
    </span>
  );
}
