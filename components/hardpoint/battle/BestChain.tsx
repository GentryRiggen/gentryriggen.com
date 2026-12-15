import { type ChainState, LINK_NAMES } from "@/lib/hardpoint/battle/chain";
import { DISPLAY } from "../styles";

export interface BestChainProps {
  best: ChainState["best"];
}

/**
 * Your longest chain of the battle, on the result. One link is just a good
 * move: from two it is a turn worth remembering.
 */
export default function BestChain({ best }: BestChainProps) {
  if (!best || best.count < 2) return null;
  return (
    <p
      data-testid="hp-best-chain"
      className={`${DISPLAY} mt-3 flex items-baseline justify-center gap-2 font-bold tracking-wide uppercase`}
    >
      <span className="text-xs text-[#e6edf0]/70 hp-big:text-base">
        Best chain
      </span>
      <span className="text-2xl font-black text-white italic drop-shadow-[0_0_12px_#ffd400] hp-big:text-4xl">
        ×{best.count}
      </span>
      <span className="text-sm text-[#ffd400] hp-big:text-lg">
        {LINK_NAMES[best.id]}
      </span>
    </p>
  );
}
