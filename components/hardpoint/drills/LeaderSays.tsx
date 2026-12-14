"use client";

import type { FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import { useTypewriter } from "../commander/useTypewriter";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface LeaderSaysProps {
  faction: FactionId;
  line: string;
  testId: string;
}

/** Your faction's leader, bobbing, with one line typed out. */
export default function LeaderSays({ faction, line, testId }: LeaderSaysProps) {
  const leader = leaderOf(faction);
  const tone = factionStyle(faction);
  const typed = useTypewriter(line);
  return (
    <div className="hp-rise flex items-end gap-3">
      <span className="hp-bob block shrink-0">
        <span
          className={`relative block h-24 w-20 overflow-hidden rounded-2xl ring-2 shadow-[0_10px_24px_rgba(0,0,0,.55)] ${tone.ring} ${PORTRAIT_TILE[leader.id]}`}
        >
          <Portrait id={leader.id} className={PORTRAIT_FILL} />
        </span>
      </span>
      <div className="relative mb-2 min-w-0 flex-1 rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-3 py-2 text-left text-[#1a2028] shadow-[0_8px_24px_rgba(0,0,0,.55)]">
        <span
          aria-hidden="true"
          className="absolute bottom-4 -left-2 block size-3.5 rotate-45 border-b-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
        />
        <p
          className={`${DISPLAY} text-xs font-bold tracking-wide text-[#991b1b] uppercase`}
        >
          {leader.name}
        </p>
        <p
          data-testid={testId}
          aria-label={line}
          className={`${DISPLAY} min-h-[2.75rem] text-base leading-snug font-bold`}
        >
          {typed.shown}
        </p>
      </div>
    </div>
  );
}
