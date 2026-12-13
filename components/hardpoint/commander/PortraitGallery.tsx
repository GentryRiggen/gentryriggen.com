import { EXPRESSIONS } from "@/lib/hardpoint/commander/chatter";
import { COMMANDERS } from "@/lib/hardpoint/commander/commanders";
import { DISPLAY, SAFE_INSETS } from "../styles";
import Portrait, { PORTRAIT_TILE } from "./Portrait";

interface PortraitGalleryProps {
  onClose: () => void;
}

/**
 * Every commander in every expression, at chip size. Opened only from the
 * test hooks (`window.__hardpoint.showPortraits()`), for checking the art.
 */
export default function PortraitGallery({ onClose }: PortraitGalleryProps) {
  return (
    <div
      role="dialog"
      aria-label="Commander portraits"
      data-testid="hp-portraits"
      onClick={onClose}
      className={`fixed inset-0 z-[60] overflow-y-auto bg-[#0b0f14] px-3 ${SAFE_INSETS}`}
    >
      <div className="mx-auto flex max-w-md flex-col gap-2 py-3">
        <div className="grid grid-cols-5 gap-1.5 pl-[4.5rem]">
          {EXPRESSIONS.map((e) => (
            <span
              key={e}
              className={`${DISPLAY} text-center text-[10px] font-bold tracking-wide text-[#7dd3fc] uppercase`}
            >
              {e}
            </span>
          ))}
        </div>
        {COMMANDERS.map((c) => (
          <div key={c.id} className="flex items-center gap-1.5">
            <span
              className={`${DISPLAY} w-[4.2rem] shrink-0 text-xs leading-tight font-bold text-[#e6edf0]`}
            >
              {c.name}
            </span>
            <div className="grid flex-1 grid-cols-5 gap-1.5">
              {EXPRESSIONS.map((e) => (
                <span
                  key={e}
                  className={`block aspect-square overflow-hidden rounded-xl ring-2 ring-[#334155] ${PORTRAIT_TILE[c.id]}`}
                >
                  <Portrait id={c.id} expression={e} className="size-full" />
                </span>
              ))}
            </div>
          </div>
        ))}
        <div className="mt-2 grid grid-cols-3 gap-2">
          {COMMANDERS.map((c) => (
            <span
              key={c.id}
              className={`block aspect-square overflow-hidden rounded-2xl ring-2 ring-[#d97706] ${PORTRAIT_TILE[c.id]}`}
            >
              <Portrait id={c.id} className="size-full" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
