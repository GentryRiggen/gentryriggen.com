"use client";

import { useState } from "react";
import type { GrownBoat } from "@/lib/quiz/boat/view";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { untilWords } from "@/lib/quiz/client/parentLevels";
import {
  failureWords,
  SKILL_IDS,
  SKILL_NAMES,
} from "@/lib/quiz/client/parentWords";
import type { Nap } from "@/lib/quiz/levels/view";
import type { SkillId } from "@/lib/quiz/types";
import { LINE, SIDE_BUTTON, SOFT } from "./look";
import { ErrorLine } from "./ui";
import { useAct } from "./useAct";

export const nappingIn = ({ skills }: GrownBoat): [SkillId, Nap][] =>
  SKILL_IDS.flatMap((id) => {
    const { nap } = skills[id];
    return nap ? [[id, nap] as [SkillId, Nap]] : [];
  });

interface NapsProps {
  api: ParentApi;
  kidId: string;
  naps: [SkillId, Nap][];
  onChanged: () => Promise<void>;
}

/** The skills far ahead of the others in their subject, and who is awake. */
export default function Naps({ api, kidId, naps, onChanged }: NapsProps) {
  const { act, isBusy } = useAct();
  const [trouble, setTrouble] = useState<string | null>(null);
  const change = (skill: SkillId, isAwake: boolean) =>
    act(async () => {
      setTrouble(null);
      const reply = await api.wake(kidId, skill, isAwake);
      if (reply.ok) await onChanged();
      else setTrouble(failureWords(reply));
      return reply;
    });
  return (
    <div className="space-y-2">
      <p className={`text-[0.95rem] ${SOFT}`}>
        Far ahead of the others in their subject. Nothing new is asked here
        while those catch up, only what is due to come back.
      </p>
      <ul>
        {naps.map(([id, nap]) => {
          const isResting = nap.is === "resting";
          return (
            <li
              key={id}
              className={`flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0 ${LINE}`}
            >
              <span className="min-w-0">
                <span className="block font-bold">{SKILL_NAMES[id].name}</span>
                {!isResting && (
                  <span className={`block text-sm ${SOFT}`}>
                    Awake until {untilWords(nap.until)}
                  </span>
                )}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void change(id, isResting)}
                aria-label={`${isResting ? "Wake" : "Let rest"}: ${SKILL_NAMES[id].name}`}
                className={`${SIDE_BUTTON} shrink-0`}
              >
                {isResting ? "Wake it" : "Let it rest"}
              </button>
            </li>
          );
        })}
      </ul>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
    </div>
  );
}
