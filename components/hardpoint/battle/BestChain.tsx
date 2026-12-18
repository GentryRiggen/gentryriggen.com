import { type ChainState, LINK_NAMES } from "@/lib/hardpoint/battle/chain";
import { DISPLAY } from "../styles";

export interface BestChainProps {
  best: ChainState["best"];
  /** Your longest against this commander, before this battle (0.60.0). */
  record?: { name: string; count: number } | null;
}

/**
 * Your longest chain of the battle, on the result. One link is just a good
 * move: from two it is a turn worth remembering. Longer than you ever made
 * against this commander, it says so; they will remember it (0.60.0).
 */
export default function BestChain({ best, record = null }: BestChainProps) {
  if (!best || best.count < 2) return null;
  const isRecord = record !== null && best.count > record.count;
  return (
    <p
      data-testid="hp-best-chain"
      className={`${DISPLAY} mt-3 flex flex-wrap items-baseline justify-center gap-x-2 font-bold`}
    >
      <span className="text-xs text-[#a9b4c2] hp-big:text-base">
        Best chain
      </span>
      <span className="text-2xl font-bold text-white drop-shadow-[0_0_12px_#f2c14e] hp-big:text-4xl">
        ×{best.count}
      </span>
      <span className="text-sm text-[#f2c14e] hp-big:text-lg">
        {LINK_NAMES[best.id]}
      </span>
      {isRecord && (
        <span
          data-testid="hp-chain-record"
          className="text-sm text-white hp-big:text-lg"
        >
          Your longest against {record.name}
        </span>
      )}
    </p>
  );
}
