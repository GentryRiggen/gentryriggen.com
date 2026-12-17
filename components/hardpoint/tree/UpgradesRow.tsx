import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Trees } from "@/lib/hardpoint/tree/tree";
import { NEON_VAR } from "../faction/factionStyle";
import Chevron from "../menu/Chevron";
import { FOCUS, HEADING } from "../menu/look";
import NextUpgrade from "./NextUpgrade";
import ScrapIcon from "./ScrapIcon";

interface UpgradesRowProps {
  faction: FactionId;
  scrap: number;
  trees: Trees;
  onOpen: () => void;
  testId: string;
  className?: string;
}

/** The way to the Upgrades page: your Scrap, and your next special card. */
export default function UpgradesRow({
  faction,
  scrap,
  trees,
  onOpen,
  testId,
  className = "border-y border-[#262b33]",
}: UpgradesRowProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      data-faction={faction}
      data-scrap={scrap}
      onClick={onOpen}
      className={`${NEON_VAR[faction]} ${FOCUS} flex min-h-14 w-full shrink-0 touch-manipulation items-center gap-2.5 rounded-[2px] py-2 text-left transition-colors active:bg-[#12151b] ${className}`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={`${HEADING} text-2xl`}>Upgrades</span>
        <NextUpgrade faction={faction} scrap={scrap} trees={trees} />
      </span>
      <ScrapIcon className="size-5" />
      <span
        className={`${HEADING} text-3xl text-[var(--hp-neon,#e4ff1a)] tabular-nums`}
      >
        {scrap}
        <span className="sr-only"> Scrap</span>
      </span>
      <Chevron className="size-4 shrink-0 text-[#98a2b0]" />
    </button>
  );
}
