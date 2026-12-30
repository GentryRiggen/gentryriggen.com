import { Lock } from "lucide-react";
import { SEA_IDS, type SeaId } from "@/lib/tides-out/ids";
import {
  isOpen,
  SEA_STARS,
  secretsIn,
  starsIn,
  starsOf,
  type Progress,
} from "@/lib/tides-out/progress";
import { SEAS } from "@/lib/tides-out/seas";
import { seaPicture } from "../pictures";
import { DISPLAY, FOCUS, Star } from "./kit";
import Sheet from "./Sheet";

interface SeaMapProps {
  progress: Progress;
  onPick: (sea: SeaId) => void;
  onLocked: (sea: SeaId) => void;
  onClose: () => void;
}

/** Five seas, each a poster. */
export default function SeaMap({
  progress,
  onPick,
  onLocked,
  onClose,
}: SeaMapProps) {
  const have = starsOf(progress);
  return (
    <Sheet
      title="Seas"
      testId="seas"
      onClose={onClose}
      aside={
        <span className="flex items-center gap-1 text-2xl font-extrabold tabular-nums">
          <Star isOn className="size-8" />
          {have}
        </span>
      }
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SEA_IDS.map((id) => {
          const open = isOpen(progress, id);
          return (
            <li key={id}>
              <button
                type="button"
                data-testid={`sea-${id}`}
                data-open={open}
                onClick={() => (open ? onPick(id) : onLocked(id))}
                className={`relative block w-full touch-manipulation overflow-hidden rounded-2xl border-4 border-[#12343b] bg-[#12343b] text-left shadow-[0_6px_0_#12343b] active:translate-y-1 active:shadow-none ${FOCUS}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={seaPicture(id)}
                  alt=""
                  width={640}
                  height={360}
                  draggable={false}
                  className={`aspect-video w-full object-cover ${open ? "" : "opacity-45 grayscale"}`}
                />
                {!open && (
                  <span className="absolute top-3 right-3 flex items-center gap-2 rounded-full border-4 border-[#12343b] bg-[#fff3dc] px-3 py-1 text-xl font-extrabold text-[#12343b]">
                    <Lock
                      className="size-5"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                    {SEA_STARS[id]}
                    <Star isOn className="size-6" />
                  </span>
                )}
                <span className="block bg-[#fff3dc] px-3 py-2 text-[#12343b]">
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={`${DISPLAY} text-2xl leading-tight text-[#d8430c]`}
                    >
                      {SEAS[id].name}
                    </span>
                    {open && (
                      <span className="flex shrink-0 items-center gap-1 text-lg font-extrabold tabular-nums">
                        <Star isOn className="size-6" />
                        {starsIn(progress, id)}/18
                      </span>
                    )}
                  </span>
                  <span className="block text-base leading-snug font-medium">
                    {open
                      ? SEAS[id].line
                      : `${SEA_STARS[id] - have} more ${SEA_STARS[id] - have === 1 ? "star" : "stars"} to pull this plug.`}
                  </span>
                  {open && (
                    <span className="block text-base font-semibold text-[#0b7f7b]">
                      {secretsIn(progress, id)} of 4 lost things found
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
