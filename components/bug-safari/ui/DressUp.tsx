import { hatUrl } from "@/lib/bug-safari/art";
import { ALL_BUGS, BUGS, type BugId } from "@/lib/bug-safari/bugs";
import { HAT_IDS, HAT_NAMES, type HatId } from "@/lib/bug-safari/hats";
import type { Progress } from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { BugPicture, PAPER, Push } from "./kit";

interface DressUpProps {
  progress: Progress;
  bug: BugId;
  hat: HatId | null;
  onBug: (id: BugId) => void;
  onHat: (id: HatId | null) => void;
  onSnap: () => void;
  onBack: () => void;
}

const CELL =
  "flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-xl border-[3px] p-1 active:scale-90 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:size-20 short:size-14";

/** A hat for a bug, and a photo of it. */
export default function DressUp({
  progress,
  bug,
  hat,
  onBug,
  onHat,
  onSnap,
  onBack,
}: DressUpProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 landscape:flex-row ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <Push
        label="Back to the map"
        icon="back"
        isIconOnly
        onClick={onBack}
        testId="back"
        className="self-start"
      />
      <section
        aria-label="Dress-up"
        className={`pointer-events-auto flex max-h-[54dvh] min-h-0 flex-col gap-3 rounded-[14px_24px_12px_26px] border-[3px] border-[#26331f] p-3 shadow-[5px_7px_0_rgba(20,32,15,0.55)] sm:p-5 landscape:max-h-none landscape:w-[36vw] landscape:min-w-80 short:w-[46vw] short:gap-2 short:p-3 ${PAPER}`}
      >
        <h2 className="bs-display text-3xl leading-none sm:text-4xl short:hidden">
          {BUGS[bug].name}
        </h2>
        <ul className="-mx-1 flex shrink-0 touch-pan-x gap-2 overflow-x-auto p-1">
          {ALL_BUGS.filter(({ id }) => progress.met[id]).map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                aria-label={name}
                aria-pressed={id === bug}
                data-testid={`model-${id}`}
                onClick={() => onBug(id)}
                className={`${CELL} ${id === bug ? "border-[#e8642c] bg-[#ffe7a8]" : "border-transparent bg-[#fffdf3]"}`}
              >
                <BugPicture id={id} className="h-full w-full" />
              </button>
            </li>
          ))}
        </ul>
        <ul className="flex min-h-0 flex-1 touch-pan-y flex-wrap content-start justify-center gap-2 overflow-y-auto border-t-[3px] border-dashed border-[#c9b679] pt-3">
          {HAT_IDS.map((id) => (
            <li key={id}>
              <button
                type="button"
                aria-label={HAT_NAMES[id]}
                aria-pressed={id === hat}
                data-testid={`hat-${id}`}
                onClick={() => onHat(id === hat ? null : id)}
                className={`${CELL} ${id === hat ? "border-[#e8642c] bg-[#ffe7a8]" : "border-transparent bg-[#fffdf3]"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={hatUrl(id)}
                  alt=""
                  draggable={false}
                  className="pointer-events-none h-full w-full object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
        <Push
          label="Say cheese!"
          icon="star"
          tone="sun"
          onClick={onSnap}
          testId="snap"
          className="w-full"
        />
      </section>
    </div>
  );
}

interface PhotoProps {
  picture: string;
  title: string;
  onKeep: () => void;
  onClose: () => void;
}

/** The photo that came out. */
export function DressPhoto({ picture, title, onKeep, onClose }: PhotoProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="dress-photo"
      className={`absolute inset-0 flex flex-col items-center justify-center gap-6 overflow-y-auto bg-[#14200f]/75 short:flex-row ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={picture}
        alt={title}
        className="bs-pop max-h-[66dvh] min-h-0 max-w-full -rotate-2 shadow-[0_14px_40px_rgba(0,0,0,0.6)] short:max-h-[80dvh]"
      />
      <div className="flex flex-wrap justify-center gap-4 short:flex-col">
        <Push
          label="Keep it"
          icon="share"
          onClick={onKeep}
          testId="keep-photo"
        />
        <Push
          label="Another one!"
          icon="star"
          tone="sun"
          onClick={onClose}
          testId="another-photo"
        />
      </div>
    </div>
  );
}
