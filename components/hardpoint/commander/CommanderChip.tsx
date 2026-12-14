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
      className={`relative shrink-0 ${isBig ? "min-h-[4.5rem] w-[4.5rem]" : "min-h-16 w-14"} touch-manipulation overflow-hidden rounded-xl border-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
        commander.isBoss ? "border-[#dc2626]" : "border-[#7f1d1d]"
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
