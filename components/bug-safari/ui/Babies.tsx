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
      className={`absolute inset-0 flex flex-col gap-4 overflow-y-auto bs-canvas text-[#26331f]  ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-4">
        <Push
          label="Back to the map"
          icon="back"
          isIconOnly
          onClick={onBack}
          testId="back"
        />
        <h2 className="text-2xl leading-tight bs-display text-[#f8efd6] sm:text-4xl">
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
            className="relative cursor-pointer overflow-hidden rounded-[14px_22px_12px_24px] border-[3px] border-[#26331f] bg-[#9cc46f] text-left shadow-[0_5px_0_#14200f] transition-transform active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={babyUrl(id)}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-[57%_50%]"
            />
            {/* safe-area-ok: pinned to its card, not to the screen. */}
            <span className="absolute inset-x-0 bottom-0 bg-[#fbf3dc] px-4 py-3 text-center bs-display text-3xl text-[#26331f]">
              {BABIES[id].name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
