import type { Bug } from "@/lib/bug-safari/bugs";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { SONGS } from "../audio/sounds";
import Icon, { type IconId } from "./icons";
import { PAPER, Push } from "./kit";
import SizeCard from "./SizeCard";

export type LookTool = "legs" | "move" | "size" | "outside" | "song";

interface LookPanelProps {
  bug: Bug;
  stars: number;
  /** Its name when it came in a rare colour. */
  rareName?: string;
  isNew: boolean;
  text: string;
  /** What the words are about: a star, a tool or nothing. */
  active: LookTool | number | null;
  leaveLabel: string;
  leaveIcon: IconId;
  isLeaving: boolean;
  onRepeat: () => void;
  onStar: (index: number) => void;
  onTool: (tool: LookTool) => void;
  onZoom: (k: number) => void;
  onLeave: () => void;
}

/**
 * Beside the bug on a wide screen, under it on a tall one: its name, three
 * secrets, and things to do together. The bug itself stays uncovered. Only
 * the words ever scroll, so the way out is always in view; on a sideways
 * phone (`short:`) everything is packed tighter.
 */
export default function LookPanel({
  bug,
  stars,
  rareName,
  isNew,
  text,
  active,
  leaveLabel,
  leaveIcon,
  isLeaving,
  onRepeat,
  onStar,
  onTool,
  onZoom,
  onLeave,
}: LookPanelProps) {
  const tools: { id: LookTool; icon: IconId; label: string }[] = [
    { id: "legs", icon: "legs", label: "Legs" },
    { id: "move", icon: "move", label: "Move" },
    { id: "size", icon: "size", label: "How big?" },
    { id: "outside", icon: "outside", label: "Find one" },
  ];
  if (SONGS[bug.id])
    tools.splice(2, 0, { id: "song", icon: "song", label: "Sound" });
  if (isLeaving) return null;
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-end landscape:flex-row landscape:items-stretch ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="relative flex min-h-0 flex-1 items-start justify-end landscape:items-end landscape:justify-start">
        <div className="flex flex-col gap-3 landscape:flex-row">
          <ZoomButton label="Closer" sign="+" onClick={() => onZoom(1.35)} />
          <ZoomButton
            label="Further"
            sign="−"
            onClick={() => onZoom(1 / 1.35)}
          />
        </div>
        {active === "size" && (
          <div className="absolute inset-0 flex items-center justify-center p-2">
            <SizeCard bug={bug} />
          </div>
        )}
      </div>
      <section
        aria-label={bug.name}
        className={`bs-pop pointer-events-auto flex max-h-[54dvh] flex-col gap-3 rounded-[14px_24px_12px_26px] border-[3px] border-[#26331f] p-4 shadow-[5px_7px_0_rgba(20,32,15,0.55)] sm:gap-4 sm:p-6 short:gap-2 short:p-3 landscape:max-h-none landscape:w-[36vw] landscape:min-w-80 short:w-[46vw] ${PAPER}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-2 landscape:flex-col short:flex-row short:items-center">
          <div className="min-w-0">
            {isNew && (
              <span className="mb-1 inline-block bs-display bs-stamp -rotate-3 rounded-lg short:hidden bg-[#cf4257] px-3 py-0.5 text-xl text-[#fff8e4]">
                {rareName ? "Super rare!" : "New friend!"}
              </span>
            )}
            <h2 className="bs-display text-4xl leading-none sm:text-5xl short:text-3xl">
              {rareName ?? bug.name}
            </h2>
            <p className="mt-1 text-xl leading-tight text-[#6c6338] sm:text-2xl short:mt-0.5 short:text-base">
              {bug.kind}
            </p>
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Secrets">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => onStar(i)}
                aria-label={
                  i < stars ? `Secret ${i + 1}` : `Secret ${i + 1}, not learned`
                }
                data-testid={`star-${i}`}
                className={`flex size-14 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed active:scale-90 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:size-16 short:size-11 ${
                  active === i
                    ? "border-[#e8642c] bg-[#ffe7a8]"
                    : "border-[#c9b679]"
                } ${i < stars ? "text-[#e8962a]" : "text-[#d8c897]"}`}
              >
                <Icon id="star" className="size-9 short:size-7" />
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onRepeat}
          data-testid="look-text"
          aria-label={`${text} Hear it again`}
          className="flex min-h-20 cursor-pointer items-start gap-3 overflow-y-auto overscroll-contain rounded-lg bg-[#fffdf3] p-4 text-left text-2xl leading-[1.375] shadow-[inset_0_0_0_2px_#d9c88f] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:text-[1.9rem] landscape:min-h-0 landscape:flex-1 short:px-3 short:py-2 short:text-xl"
        >
          <Icon id="speaker" className="mt-1 size-8 text-[#e8642c]" />
          <span aria-live="polite" className="bs-ruled flex-1">
            {text}
          </span>
        </button>

        <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-2">
          {tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onTool(tool.id)}
              data-testid={`tool-${tool.id}`}
              className={`flex min-h-[4.5rem] cursor-pointer flex-col short:min-h-14 short:gap-0.5 items-center justify-center gap-1 rounded-xl border-2 border-[#26331f] text-center text-lg leading-none active:scale-95 focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:text-xl short:text-base ${
                active === tool.id
                  ? "bg-[#f2b632] text-[#26331f]"
                  : "bg-[#fffdf3] text-[#26331f]"
              }`}
            >
              <Icon id={tool.icon} className="size-8 short:size-7" />
              {tool.label}
            </button>
          ))}
        </div>

        <Push
          label={leaveLabel}
          icon={leaveIcon}
          tone="sun"
          size="lg"
          onClick={onLeave}
          testId="leave"
          className="w-full short:min-h-14 short:text-2xl"
        />
      </section>
    </div>
  );
}

function ZoomButton({
  label,
  sign,
  onClick,
}: {
  label: string;
  sign: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="pointer-events-auto flex size-16 cursor-pointer items-center justify-center bs-display rounded-[46%_54%_50%_50%/52%_48%_54%_46%] border-[3px] border-[#26331f] bg-[#fbf3dc] text-5xl leading-none text-[#26331f] shadow-[0_5px_0_#26331f] active:translate-y-1 active:shadow-none focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
    >
      <span className="-mt-1.5">{sign}</span>
    </button>
  );
}
