import type { FactionId } from "@/lib/hardpoint/battle/types";
import { NEON_VAR } from "../faction/factionStyle";
import Chevron from "../menu/Chevron";
import { FOCUS, HEADING, MUTED } from "../menu/look";

interface ContractsRowProps {
  faction: FactionId;
  /** Contracts held: the weekly and the dailies. */
  held: number;
  onOpen: () => void;
  className?: string;
}

/** The title's way to Contracts (0.80.0): how many are open. Static. */
export default function ContractsRow({
  faction,
  held,
  onOpen,
  className = "",
}: ContractsRowProps) {
  return (
    <button
      type="button"
      data-testid="hp-contracts-open"
      data-held={held}
      onClick={onOpen}
      className={`${NEON_VAR[faction]} ${FOCUS} flex min-h-12 w-full shrink-0 touch-manipulation items-center gap-2.5 rounded-[4px] py-1.5 text-left transition-colors active:bg-white/10 ${className}`}
    >
      <span className={`${HEADING} flex-1 text-2xl`}>Contracts</span>
      <span className={`text-sm ${MUTED}`}>
        <span
          className={`${HEADING} text-2xl text-[var(--hp-neon,#f2c14e)] tabular-nums`}
        >
          {held}
        </span>{" "}
        open
      </span>
      <Chevron className="size-4 shrink-0 text-[#a9b4c2]" />
    </button>
  );
}
