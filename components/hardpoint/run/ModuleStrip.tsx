import { MODULES, type ModuleId } from "@/lib/hardpoint/run/modules";
import ModuleIcon from "./ModuleIcon";

interface ModuleStripProps {
  modules: readonly ModuleId[];
  /** The one being read (a steady ring), or null. */
  selected: ModuleId | null;
  onTap: (id: ModuleId) => void;
  /** Whose: the player's in amber, a commander's in red. */
  isEnemy?: boolean;
  testId?: string;
}

/**
 * Fitted modules as a compact row of icons. Tap one to read it (the
 * parent shows the words); no glow asks to be tapped.
 */
export default function ModuleStrip({
  modules,
  selected,
  onTap,
  isEnemy = false,
  testId = "hp-modules",
}: ModuleStripProps) {
  if (modules.length === 0) return null;
  return (
    <ul
      data-testid={testId}
      aria-label={isEnemy ? "Their modules" : "Your modules"}
      className="flex shrink-0 flex-wrap items-center gap-1"
    >
      {modules.map((id) => (
        <li key={id}>
          <button
            type="button"
            data-testid={`${testId}-${id}`}
            aria-pressed={selected === id}
            aria-label={`${MODULES[id].name}: ${MODULES[id].effect}`}
            onClick={(event) => {
              event.stopPropagation();
              onTap(id);
            }}
            className={`grid size-10 touch-manipulation place-items-center rounded-lg border-2 bg-[#0b0f14]/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
              selected === id
                ? "border-[#7dd3fc] bg-[#0b2130]"
                : isEnemy
                  ? "border-[#7f1d1d]"
                  : "border-[#7c4204]"
            }`}
          >
            <ModuleIcon id={id} className="size-7" />
          </button>
        </li>
      ))}
    </ul>
  );
}
