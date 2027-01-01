import type { Rank } from "@/lib/floodgate/types";
import { DISPLAY, LEGIBLE } from "./kit";
import { nowIsA } from "./names";

interface RankTitleProps {
  name: string;
  rank: Rank;
  brings: string;
}

/** A milestone, as a film shows its title: free over the valley, then gone. */
export default function RankTitle({ name, rank, brings }: RankTitleProps) {
  return (
    <div
      role="status"
      data-testid="rank-title"
      // safe-area-ok: a third of the way down, in the middle
      className={`pointer-events-none absolute inset-x-0 top-[19%] flex flex-col items-center gap-3 px-20 text-center text-balance text-[#f4eee0] fg-phone:top-[17%] fg-phone:gap-1.5 fg-phone:px-14 ${LEGIBLE}`}
    >
      <p
        className={`fg-rank text-7xl fg-phone:text-[2rem] fg-phone:landscape:text-3xl ${DISPLAY}`}
      >
        {nowIsA(name, rank)}
      </p>
      <p className="fg-rank-under text-2xl leading-tight font-semibold fg-phone:text-base">
        {brings}
      </p>
    </div>
  );
}
