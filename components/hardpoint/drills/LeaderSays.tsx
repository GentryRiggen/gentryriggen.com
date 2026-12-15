"use client";

import type { FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import { useTypewriter } from "../commander/useTypewriter";
import { HEADING, MUTED } from "../menu/look";

interface LeaderSaysProps {
  faction: FactionId;
  line: string;
  testId: string;
}

/** Your faction's leader, and one line of theirs typed out beside them. */
export default function LeaderSays({ faction, line, testId }: LeaderSaysProps) {
  const leader = leaderOf(faction);
  const typed = useTypewriter(line);
  return (
    <div className="flex items-center gap-4 text-left">
      <span className="relative block h-28 w-[5.6rem] shrink-0 overflow-hidden rounded-[4px] md:h-40 md:w-32">
        <Portrait id={leader.id} className={PORTRAIT_FILL} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p
          data-testid={testId}
          aria-label={line}
          className={`${HEADING} min-h-[4.5rem] text-2xl font-semibold md:min-h-[4rem] md:text-3xl`}
        >
          {typed.shown}
        </p>
        <p className={`text-sm ${MUTED}`}>{leader.name}</p>
      </div>
    </div>
  );
}
