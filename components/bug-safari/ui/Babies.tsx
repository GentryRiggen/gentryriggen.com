import { babyUrl } from "@/lib/bug-safari/art";
import { BABIES, BABY_IDS, type BabyId } from "@/lib/bug-safari/babies";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { Push } from "./kit";

interface BabiesProps {
  onPick: (id: BabyId) => void;
  onBack: () => void;
}

/** Whose egg shall we look after? */
export default function Babies({ onPick, onBack }: BabiesProps) {
  return (
    <div
      className={`absolute inset-0 flex flex-col gap-4 overflow-y-auto bg-[#dcebc3] text-[#2f3d1c] dark:bg-[#dcebc3] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-4">
        <Push
          label="Back to the map"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <h2 className="text-2xl leading-tight font-bold sm:text-4xl">
          Who shall we raise?
        </h2>
      </header>
      <div className="grid flex-1 auto-rows-[minmax(11rem,1fr)] gap-4 pb-2 landscape:grid-cols-3">
        {BABY_IDS.map((id) => (
          <button
            key={id}
            type="button"
            data-testid={`baby-${id}`}
            onClick={() => onPick(id)}
            className="relative cursor-pointer overflow-hidden rounded-[2rem] border-4 border-[#fffaec] bg-[#9cc46f] text-left shadow-[0_5px_0_#b4c992] transition-transform active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={babyUrl(id)}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-[57%_50%]"
            />
            {/* safe-area-ok: pinned to its card, not to the screen. */}
            <span className="absolute inset-x-0 bottom-0 bg-[#fffaec] px-4 py-3 text-center text-2xl font-semibold text-[#2f3d1c]">
              {BABIES[id].name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
