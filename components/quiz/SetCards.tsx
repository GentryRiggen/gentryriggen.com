import type { SetInvite } from "@/lib/quiz/sets";
import { GoIcon } from "./icons";
import Drawn from "./ink/Drawn";
import { LoosePeg } from "./ink/Scenery";
import { DISPLAY, shown, SLAB } from "./look";
import { useStray } from "./useStray";

/** As many as a phone holds. The rest come up when one of these is done. */
const MOST = { usual: 3, crowded: 2 };

/**
 * The ones with something to ask, the newest first. An older function sends
 * none. `room`: "crowded" beside a note, or the longer words of the first time.
 */
export const setsToShow = (
  sets: readonly SetInvite[] = [],
  room: keyof typeof MOST
): SetInvite[] => sets.filter(({ left }) => left > 0).slice(0, MOST[room]);

/** For those who can't read them. "" when there are none. */
export const setsAloud = (sets: readonly SetInvite[]): string =>
  sets.length > 0
    ? `From your grown-up: ${sets.map(({ title }) => title).join(". ")}.`
    : "";

/**
 * What a grown-up has made for them, pinned to his line. They may, and need
 * not. It hangs still, as there are things on it to press.
 */
export default function SetCards({
  sets,
  isOff,
  onPick,
}: {
  sets: SetInvite[];
  isOff: boolean;
  onPick: (set: SetInvite) => void;
}) {
  const isStray = useStray();
  return (
    <section
      aria-label="From your grown-up"
      className="relative isolate mx-auto w-[calc(100%-3.5rem)] max-w-xl px-3.5 pt-6 pb-4 text-dunno-ink sm:px-6 sm:pt-9 sm:pb-8 dunno-low:sm:pt-6 dunno-low:sm:pb-5"
    >
      <LoosePeg fill="fill-dunno-body" className="-top-4 left-[14%]!" />
      <LoosePeg fill="fill-dunno-body" className="-top-4 left-[86%]!" />
      <Drawn fill="fill-dunno-sun" corner={12} wobble={3} />
      <h2
        className={`${DISPLAY} text-lg leading-tight font-extrabold sm:text-2xl`}
      >
        From your grown-up
      </h2>
      <ul className="mt-2.5 flex flex-col gap-2.5 sm:mt-4 sm:gap-4 dunno-low:sm:mt-3 dunno-low:sm:gap-3">
        {sets.map((set) => (
          <li key={set.id}>
            <button
              type="button"
              disabled={isOff}
              onClick={() => !isStray() && onPick(set)}
              className={`${SLAB} relative isolate flex min-h-13 w-full items-center justify-between gap-2 px-3.5 py-1.5 text-left text-xl leading-tight font-bold disabled:opacity-60 sm:min-h-18 sm:gap-3 sm:px-5 sm:text-[1.6rem] dunno-low:sm:min-h-15`}
            >
              <Drawn fill="fill-dunno-page" pen={3.5} corner={18} />
              <span className="min-w-0 break-words">{shown(set.title)}</span>
              <GoIcon className="size-6 shrink-0 sm:size-9" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
