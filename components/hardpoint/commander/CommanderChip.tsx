import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "./Portrait";

interface CommanderChipProps {
  commander: Commander;
  expression: Expression;
  onTap: () => void;
  /** A tablet's (0.21.1): a bigger face. */
  isBig?: boolean;
}

/** Their face beside their Walker bar. Tap to read who they are. */
export default function CommanderChip({
  commander,
  expression,
  onTap,
  isBig = false,
}: CommanderChipProps) {
  return (
    <button
      type="button"
      data-testid="hp-commander-chip"
      data-expression={expression}
      aria-label={`${commander.name}: about this commander`}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`relative shrink-0 touch-manipulation overflow-hidden rounded-[4px] border border-[#262b33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        isBig ? "h-[5.5rem] w-[4.5rem]" : "h-[4.25rem] w-[3.25rem]"
      } ${PORTRAIT_TILE[commander.id]}`}
    >
      <span
        key={expression}
        className={`absolute inset-0 block ${
          expression === "angry" || expression === "defeated"
            ? "hp-shake"
            : "hp-bump"
        }`}
      >
        <Portrait
          id={commander.id}
          expression={expression}
          className={PORTRAIT_FILL}
        />
      </span>
    </button>
  );
}
